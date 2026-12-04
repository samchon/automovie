import type { AutoMovieVector3Tuple, IAutoMovieHumanArmBones, IAutoMovieHumanArmBreadth, IAutoMovieHumanArmFrame, IAutoMovieHumanArmHandControls, IAutoMovieHumanArmJointWindows, IAutoMovieHumanArmWalk, IAutoMovieHumanSectionSite, IAutoMovieHumanSectionSource, IAutoMovieHumanSiteControls, IAutoMovieHumanWalkPart, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieHumanArmBreadth } from "../../../generation/AutoMovieHumanArmBreadth";
import { AutoMovieHumanArmFrame } from "../../../generation/AutoMovieHumanArmFrame";
import { AutoMovieHumanArmHandControls } from "../../../generation/AutoMovieHumanArmHandControls";
import { AutoMovieHumanSiteControls } from "../../../generation/AutoMovieHumanSiteControls";

import { ORDER } from "./ORDER";

export function prepare(
  name: string,
  bones: Pick<IAutoMovieHumanArmBones.IBones, "shoulder" | "elbow" | "wrist">,
  knuckle: AutoMovieVector3Tuple,
  reach: number,
  sites: IAutoMovieHumanArmWalk.ISiteLaw[],
  joints: IAutoMovieHumanArmJointWindows,
  gap: number,
  crease?: AutoMovieVector3Tuple,
  radial?: AutoMovieVector3Tuple,
  measuring?: IAutoMovieHumanArmWalk.IMeasuring,
  connection?: IAutoMovieHumanArmWalk.IShared,
): IAutoMovieHumanArmWalk.IPrepared {
  // A shared frame is one its owner already created successfully.
  const arranged: IAutoMovieResult<IAutoMovieHumanArmFrame.IOutput> =
    connection !== undefined
      ? { success: true, value: connection.frame }
      : AutoMovieHumanArmFrame.create({
          name,
          bones,
          knuckle,
          reach,
          sites,
          joints,
          gap,
          crease,
          radial,
          order: ORDER,
        });
  function fail(detail: string): IAutoMovieHumanArmWalk.IPrepared {
    return {
      controls: null,
      diagnostics: [
        {
          producer: `view.${name}`,
          level: 2,
          contract: "shoulder source",
          detail,
        },
      ],
    };
  }
  if (!arranged.success) return fail(arranged.reason);
  const arrangement: IAutoMovieHumanArmFrame.IOutput = arranged.value;
  const source: IAutoMovieHumanWalkPart.ISource = arrangement.source;
  const run: number = arrangement.run;
  const d: number = arrangement.humerus;
  const handControls: IAutoMovieHumanArmHandControls.IOutput | undefined =
    connection?.hand ??
    (source.input.sites.some(
      (site: IAutoMovieHumanSectionSite): boolean => site.site === "forearm",
    ) &&
    source.input.sites.some(
      (site: IAutoMovieHumanSectionSite): boolean => site.site === "wrist",
    )
      ? AutoMovieHumanArmHandControls.create(arrangement)
      : undefined);
  if (handControls?.hand.controls === null) return handControls.hand;
  const connected: IAutoMovieHumanSectionSource =
    handControls?.connect(source.input) ?? source.input;

  /*
   * Original callers lacking a hand chart retain their direct whole-source
   * controls.
   */
  function shared(
    input: IAutoMovieHumanSectionSource,
  ): IAutoMovieHumanArmWalk.IPrepared {
    const prepared: IAutoMovieHumanSiteControls.IOutput =
      AutoMovieHumanSiteControls.prepare(input);
    if (prepared.controls === null)
      return { controls: null, diagnostics: prepared.diagnostics };
    const original: IAutoMovieHumanSiteControls.IControls = prepared.controls;
    const wrist: IAutoMovieHumanSectionSite | undefined = input.sites.find(
      (site: IAutoMovieHumanSectionSite): boolean => site.site === "wrist",
    );
    const hand: IAutoMovieHumanArmWalk.IHandChart | null =
      wrist === undefined
        ? null
        : {
            domain: [wrist.station, original.scalars.stations.at(-1)!],
            stations: [
              wrist.station,
              ...original.scalars.stations.filter(
                (station: number): boolean => station > wrist.station,
              ),
            ],
          };
    return {
      controls: { ...original, hand },
      diagnostics: prepared.diagnostics,
    };
  }
  const prepareInput: (
    input: IAutoMovieHumanSectionSource,
  ) => IAutoMovieHumanArmWalk.IPrepared = handControls?.prepare ?? shared;
  if (measuring === undefined) return prepareInput(connected);
  const end: number = source.station(
    0,
    (run + measuring.humerus / 2) / (run + d),
  );
  if (end > source.runs[0]!.end)
    return fail(
      "The selected deltoid measuring domain enters the elbow turn",
    );
  const normalized: IAutoMovieResult<IAutoMovieHumanArmBreadth.IResult> =
    AutoMovieHumanArmBreadth.fit(
      connected,
      name.endsWith("left") ? "left" : "right",
      [0, end],
      measuring.breadth,
      measuring.lateral,
    );
  return !normalized.success
    ? fail(normalized.reason)
    : prepareInput(normalized.value.input);
}
