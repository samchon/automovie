import { AutoMovieCoreConstruction } from "@automovie/core";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSkinPreparationStage,
} from "@automovie/interface";

import type { IHumanConstructionProfile } from "../internal/construction-profile/IHumanConstructionProfile";
import { realizeHumanEyePieces } from "../internal/head/eye-construction/realizeHumanEyePieces";
import { humanEyelidPortBand } from "../internal/head/eyelid-port/humanEyelidPortBand";
import { resolveHumanMasterLodGrid } from "../internal/native-body/master-lod/resolveHumanMasterLodGrid";
import type { IHumanAssemblyProvider } from "../internal/native-body/placement/IHumanAssemblyProvider";
import type { IHumanSkinSubStageProfile } from "../internal/skin-rig/IHumanSkinSubStageProfile";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import type { IHumanCaptureSkinFallback } from "./capture/IHumanCaptureSkinFallback";
import { hydrateHumanSkinMouthLod } from "./hydrateHumanSkinMouthLod";

/**
 * Realize body, eyes, mouth pieces and preparation options from one
 * pre-realization spec so the Node archive host and Chromium fallback build
 * identical inputs without duplicating construction wiring.
 */
export function constructHumanSkinArchiveInputs(
  provider: IHumanAssemblyProvider,
  spec: IHumanSkinPreparationSpec,
  hooks?: {
    readonly onMesh?: IAutoMovieConstructionRealization.IProps["onMesh"];
    readonly phase?: (name: string) => void;
    readonly onStage?: (stage: IAutoMovieHumanSkinPreparationStage) => void;
    readonly onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
    readonly profile?: IHumanConstructionProfile;
    readonly realizationProfile?: AutoMovieCoreConstruction.IRealizationProfile;
  },
): IHumanCaptureSkinFallback {
  if (provider.sourceDigest() !== spec.specimenDigest)
    throw new Error("The skin request and its assembly source have different identities");
  const person: string = spec.revision;
  const profile: IHumanConstructionProfile | undefined = hooks?.profile;
  const realizationProfile:
    | AutoMovieCoreConstruction.IRealizationProfile
    | undefined = hooks?.realizationProfile;
  hooks?.phase?.("construction");
  const placed: ReturnType<IHumanAssemblyProvider["assemble"]> = provider.assemble(
    spec.construction,
    undefined,
    undefined,
    profile,
  );
  const overriddenPhaseFaces: ReadonlySet<string> | undefined =
    spec.grid === undefined
      ? undefined
      : new Set<string>(
          Object.entries(spec.grid)
            .filter(
              ([, faceGrid]: [
                string,
                IAutoMovieConstructionRealization.IFaceGrid,
              ]): boolean => faceGrid.phases !== undefined,
            )
            .map(([name]: [string, unknown]): string => name),
        );
  const declared: ReturnType<IHumanAssemblyProvider["construct"]> = provider.construct(
    provider.topology,
    placed,
    spec.construction.sampling.layerMm,
    undefined,
    spec.construction,
    profile,
    overriddenPhaseFaces,
    false,
    undefined,
    true,
  );
  hooks?.phase?.("realization");
  const chords: Map<string, number> | undefined =
    spec.chords === undefined
      ? undefined
      : new Map<string, number>(Object.entries(spec.chords));
  const grid:
    | Map<string, IAutoMovieConstructionRealization.IFaceGrid>
    | undefined =
    spec.grid === undefined
      ? undefined
      : resolveHumanMasterLodGrid(
          spec.grid,
          placed.body.trunk.name,
          placed.station,
          declared.root,
        );
  if (declared.mouth === undefined)
    throw new Error(`${person} declares no mouth to prepare its skin with`);
  const mouth: IAutoMovieHumanOralAnatomy = declared.mouth.mouth;
  const { eye, mouth: oral }: IHumanSkinPreparationSpec["construction"]["head"] =
    spec.construction.head;
  const eyeGrid:
    | Map<string, IAutoMovieConstructionRealization.IFaceGrid>
    | undefined =
    spec.eyeGrid === undefined
      ? undefined
      : new Map<string, IAutoMovieConstructionRealization.IFaceGrid>(
          Object.entries(spec.eyeGrid),
        );
  const real: IAutoMovieConstructionRealization.IRealization =
    AutoMovieCoreConstruction.realize(
      {
        name: `${person}.body`,
        root: declared.root,
        fills: declared.fills,
      },
      {
        chord: spec.chord,
        ...(hooks?.onMesh === undefined ? {} : { onMesh: hooks.onMesh }),
        ...(chords === undefined ? {} : { chords }),
        ...(grid === undefined ? {} : { grid }),
        sources: declared.sources,
        ...(declared.lofts === undefined ? {} : { lofts: declared.lofts }),
        ...(realizationProfile === undefined
          ? {}
          : { profile: realizationProfile }),
      },
    );
  hooks?.phase?.("pieces");
  const eyes: ReturnType<typeof realizeHumanEyePieces> = realizeHumanEyePieces(
    placed,
    eye,
    real.chains,
    humanEyelidPortBand,
    spec.piecesChord,
    profile,
    eyeGrid,
  );
  const mouthPieces: ReturnType<IHumanAssemblyProvider["mouthPieces"]> =
    provider.mouthPieces(
      mouth,
      oral,
      profile,
      hydrateHumanSkinMouthLod(spec.mouthLod),
    );
  const phase: ((name: string) => void) | undefined = hooks?.phase;
  return {
    mesh: real.mesh,
    frames: placed.frames,
    options: {
      revision: spec.revision,
      ...(spec.jaw === undefined ? {} : { jaw: spec.jaw }),
      ...(spec.skeletonId === undefined ? {} : { skeletonId: spec.skeletonId }),
      ...(spec.method === undefined ? {} : { method: spec.method }),
      ...(spec.correctives === undefined
        ? {}
        : { correctives: spec.correctives }),
      ...(spec.contact === undefined ? {} : { contact: spec.contact }),
      ...(spec.bodyRig === undefined ? {} : { bodyRig: spec.bodyRig }),
      ...(phase === undefined
        ? {}
        : { onContactProgress: (part: string): void => phase(`contact.${part}`) }),
      ...(hooks?.onStage === undefined ? {} : { onStage: hooks.onStage }),
      ...(hooks?.onSubStage === undefined
        ? {}
        : { onSubStage: hooks.onSubStage }),
      eyePieces: eyes,
      mouthPieces,
      mouth,
      faceLandmarks: provider.faceLandmarks(mouth, placed),
      diagnostics: real.diagnostics,
      pieceDiagnostics: Object.fromEntries(
        [...eyes, ...mouthPieces].map(
          (piece: (typeof eyes)[number]): [string, readonly string[]] => [
            piece.name,
            piece.diagnostics,
          ],
        ),
      ),
    },
  };
}
