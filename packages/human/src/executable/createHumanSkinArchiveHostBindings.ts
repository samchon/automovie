import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import type { AutoMovieHumanPreparedSkin } from "../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanSkinArchiveHost } from "./IHumanSkinArchiveHost";

/**
 * Bind optional CLI host callbacks (`onPhase`, `digest`) and archive encode
 * options for `prepareHumanSkinArchive`.
 *
 * Isolating this pure wiring allows `prepareHumanSkinArchive` and minimal
 * in-memory unit tests to verify host lifecycle and native-digest forwarding
 * without launching full F1 construction or introducing `node:` imports into
 * `@automovie/human`.
 */
export function createHumanSkinArchiveHostBindings(
  spec: Pick<IHumanSkinPreparationSpec, "includeCoordinates">,
  host: IHumanSkinArchiveHost | undefined,
  onSubStage:
    | ((entry: AutoMovieHumanPreparedSkin.ISubStageProfile) => void)
    | undefined,
  startMs: number,
): {
  readonly phase: (name: string) => void;
  readonly encodeOptions: AutoMovieHumanPreparedSkin.IEncodeOptions | undefined;
} {
  const includeCoordinates: boolean | undefined = spec.includeCoordinates;
  const digest: ((payload: Uint8Array) => Uint8Array) | undefined =
    host?.digest;
  const onPhase: ((name: string) => void) | undefined = host?.onPhase;

  function phase(name: string): void {
    console.error(
      "human.skin.stage " +
        JSON.stringify({ phase: name, elapsedMs: performance.now() - startMs }),
    );
    onPhase?.(name);
  }

  const encodeOptions: AutoMovieHumanPreparedSkin.IEncodeOptions | undefined =
    includeCoordinates === undefined &&
    onSubStage === undefined &&
    digest === undefined
      ? undefined
      : {
          ...(includeCoordinates === undefined ? {} : { includeCoordinates }),
          ...(digest === undefined ? {} : { digest }),
          ...(onSubStage === undefined ? {} : { onSubStage }),
        };

  return { phase, encodeOptions };
}
