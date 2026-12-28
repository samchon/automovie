import type {
  AutoMovieBodySide,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories as Factories } from "../../../model";
import { HUMAN_FEATURES } from "./HUMAN_FEATURES";
import { humanFeatureFactory } from "./humanFeatureFactory";

/** Resolve drawing choices once for the bind frame, after joint placement. */
export function prepareHumanFeatures(
  selections: IAutoMovieHumanParts["features"],
  factories: Factories | undefined,
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  measurements: IAutoMovieHumanBodyMeasures,
  identity: IAutoMovieHumanHeadIdentity,
  accuracyMm: number,
  notes: IAutoMovieConstructionDiagnostic[],
): IFeatures | undefined {
  if (!selections?.length) return undefined;
  const choices: Map<string, IAutoMovieHumanParts.IFeature> = new Map<string, IAutoMovieHumanParts.IFeature>();
  for (const choice of selections) {
    const { region, factory, side } = choice;
    if (
      factory === "anatomical" ||
      region === "jaw" ||
      region === "globe" ||
      region === "teeth"
    )
      continue;
    if (!HUMAN_FEATURES[region]) choices.set(region, choice);
    else if (side) choices.set(region + "." + side, choice);
    else {
      choices.set(region + ".left", choice);
      choices.set(region + ".right", choice);
    }
  }
  if (!choices.size) return undefined;
  const frame: Factories.IFeatureFrame = { joints, accuracyMm };
  function draw<K extends Region>(
    destination: IAutoMovieConstructionDiagnostic[],
    region: K,
    side: AutoMovieBodySide | undefined,
    sites: Factories.IFeatureInput<K>["sites"],
    anatomical: () => Factories.IFeatureParts[K],
    valid?: (part: Factories.IFeatureParts[K]) => boolean,
  ): Factories.IFeatureParts[K] {
    const selection: IAutoMovieHumanParts.IFeature | undefined = choices.get(
      side ? region + "." + side : region,
    );
    if (!selection) return anatomical();
    const builder: Factories.IFeatureBuilder<K> = humanFeatureFactory(
      region,
      selection.factory,
      factories,
    )!;
    const node: string = side === "right" ? region + ".right" : region;
    const report = (note: IAutoMovieConstructionDiagnostic): void => {
      destination.push({ ...note, node });
    };
    let original: Factories.IFeatureParts[K] | undefined;
    const measured = (): Factories.IFeatureParts[K] => {
      original ??= anatomical();
      return original;
    };
    const result: Factories.IFeatureParts[K] = builder.prepare({
      selection,
      side,
      measurements,
      identity,
      frame,
      sites,
      anatomical: measured,
      report,
    });
    if (!valid || valid(result)) return result;
    report({
      node,
      contract: "compatible facial joins",
      detail: selection.factory + " did not preserve the profile's anchors. Kept the measured profile.",
    });
    return measured();
  }
  const has = (region: Region): boolean => HUMAN_FEATURES[region]
    ? choices.has(region + ".left") || choices.has(region + ".right")
    : choices.has(region);
  // A shared layout keeps only this binder. A later drawing can use
  // the same choices without writing into an earlier result.
  const reportTo = (destination: IAutoMovieConstructionDiagnostic[]): IFeatures => ({
    has,
    reportTo,
    draw: (region, side, sites, anatomical, valid) =>
      draw(destination, region, side, sites, anatomical, valid),
  });
  return reportTo(notes);
}

type Region = Exclude<IAutoMovieHumanParts.Feature, "jaw" | "globe" | "teeth">;

interface IFeatures {
  readonly reportTo: (notes: IAutoMovieConstructionDiagnostic[]) => IFeatures;
  readonly has: (region: Region) => boolean;
  readonly draw: <K extends Region>(
    region: K,
    side: AutoMovieBodySide | undefined,
    sites: Factories.IFeatureInput<K>["sites"],
    anatomical: () => Factories.IFeatureParts[K],
    valid?: (part: Factories.IFeatureParts[K]) => boolean,
  ) => Factories.IFeatureParts[K];
}
