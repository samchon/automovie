import { AutoMovieCoreConstruction } from "@automovie/core";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSkinPreparationStage,
} from "@automovie/interface";

import type { IHumanCaptureSkinFallback } from "./capture/IHumanCaptureSkinFallback";
import { AutoMovieHumanF1 } from "../internal/native-body/f1/AutoMovieHumanF1";
import type { IHumanConstructionProfile } from "../internal/construction-profile/IHumanConstructionProfile";
import type { IHumanContactRunner } from "../internal/self-contact/IHumanContactRunner";
import type { IHumanSkinSubStageProfile } from "../internal/skin-rig/IHumanSkinSubStageProfile";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { AutoMovieHumanF1EyelidPort } from "../internal/native-body/f1/AutoMovieHumanF1EyelidPort";
import { realizeHumanEyePieces } from "../internal/head/eye-construction/realizeHumanEyePieces";
import { humanMouthPartChord } from "../internal/head/mouth-construction/humanMouthPartChord";
import type { IHumanSkinArchiveHost } from "./IHumanSkinArchiveHost";
import type { IHumanPieceTask } from "./IHumanPieceTask";
import { createHumanEyePieceTask } from "./createHumanEyePieceTask";
import { hydrateHumanSkinMouthLod } from "./hydrateHumanSkinMouthLod";
import { readHumanPieceGroups } from "./readHumanPieceGroups";

/**
 * Realize body, eyes, mouth pieces and preparation options from one
 * pre-realization spec so the Node archive host and Chromium fallback build
 * identical inputs without duplicating construction wiring.
 */
export function constructHumanSkinArchiveInputs(
  spec: IHumanSkinPreparationSpec,
  hooks?: {
    readonly onMesh?: IAutoMovieConstructionRealization.IProps["onMesh"];
    readonly phase?: (name: string) => void;
    readonly onStage?: (stage: IAutoMovieHumanSkinPreparationStage) => void;
    readonly onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
    readonly runPieces?: IHumanSkinArchiveHost["runPieces"];
    readonly runContact?: IHumanContactRunner;
    readonly profile?: IHumanConstructionProfile;
    readonly realizationProfile?: AutoMovieCoreConstruction.IRealizationProfile;
  },
): IHumanCaptureSkinFallback {
  const person: string = spec.revision;
  const profile: IHumanConstructionProfile | undefined = hooks?.profile;
  const realizationProfile:
    | AutoMovieCoreConstruction.IRealizationProfile
    | undefined = hooks?.realizationProfile;
  hooks?.phase?.("construction");
  const placed: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble(
    undefined,
    undefined,
    profile,
    spec.construction,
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
  const declared: Omit<IAutoMovieHumanF1.IConstruction, "mouth"> & {
    readonly mouth?: { readonly mouth: IAutoMovieHumanOralAnatomy };
  } = AutoMovieHumanF1.constructionFrom(
    placed,
    spec.construction.sampling.layerMm,
    undefined,
    spec.construction,
    profile,
    overriddenPhaseFaces,
    false,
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
      : new Map<string, IAutoMovieConstructionRealization.IFaceGrid>(
          Object.entries(spec.grid),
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
  function realizeBody(): IAutoMovieConstructionRealization.IRealization {
    const body: IAutoMovieConstructionRealization.IRealization =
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
    // Start the detached tail at body completion, before joining any workers.
    hooks?.phase?.("pieces");
    return body;
  }
  // Keep the instrumented serial reference intact. Only the realized pocket
  // names determine which globes survive publication, never their geometry.
  let real: IAutoMovieConstructionRealization.IRealization;
  let groups: ReturnType<typeof readHumanPieceGroups> | undefined;
  if (hooks?.runPieces !== undefined && profile === undefined) {
    const tasks: IHumanPieceTask[] = [];
    const oralChord: number = spec.mouthLod?.chord ?? humanMouthPartChord(oral);
    for (const group of ["upper", "lower", "tongue"] as const)
      tasks.push({
        group,
        mouth,
        partStepMm: oral.partStepMm,
        chord: oralChord,
        ...(spec.mouthLod === undefined ? {} : { lod: spec.mouthLod }),
      });
    tasks.push(createHumanEyePieceTask(placed, eye, spec.piecesChord, eyeGrid));
    const [body, replies] = hooks.runPieces(tasks, realizeBody);
    real = body;
    groups = readHumanPieceGroups(replies);
  } else real = realizeBody();
  const eyes: IAutoMovieHumanF1.IPiece[] = realizeHumanEyePieces(
    placed,
    eye,
    real.chains,
    AutoMovieHumanF1EyelidPort.band,
    spec.piecesChord,
    profile,
    eyeGrid,
    groups?.eye,
  );
  const mouthPieces: IAutoMovieHumanF1.IPiece[] =
    groups === undefined
      ? AutoMovieHumanF1.mouthPieces(
          declared,
          profile,
          hydrateHumanSkinMouthLod(spec.mouthLod),
          oral,
        )
      : groups.mouth;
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
      ...(hooks?.runContact === undefined
        ? {}
        : { runContact: hooks.runContact }),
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
      faceLandmarks: AutoMovieHumanF1.faceLandmarks(declared, placed),
      diagnostics: real.diagnostics,
      pieceDiagnostics: Object.fromEntries(
        [...eyes, ...mouthPieces].map(
          (piece: IAutoMovieHumanF1.IPiece): [string, readonly string[]] => [
            piece.name,
            piece.diagnostics,
          ],
        ),
      ),
    },
  };
}
