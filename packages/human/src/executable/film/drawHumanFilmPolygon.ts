import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryExpressionChannelsOperations } from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import { AutoMovieRenderHumanCartoon, AutoMovieRenderHumanPolygon } from "@automovie/render";
import * as THREE from "three";

import type { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { AutoMovieHumanCanonicalBody } from "../../skeleton/body/AutoMovieHumanCanonicalBody";
import type { IHumanFilmFigure } from "./IHumanFilmFigure";

/** Draw the person as the polygon man with the cartoon face. */
export function drawHumanFilmPolygon(
  compiler: AutoMovieCompiler,
  bones: readonly IAutoMovieHumanBindBone[],
  contacts: AutoMovieHumanModel.IPolygonContactProfile,
): IHumanFilmFigure {
  const figure: AutoMovieRenderHumanPolygon.IFigure = AutoMovieRenderHumanPolygon.createFigure({
    profile: contacts,
    evaluate: () => ({
      bones: [...bones],
      posed: bones.map(({ bone, position: [x, y, z] }): IAutoMovieHumanBonePlacement => ({
        bone, position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      })),
    }),
  });
  const object: THREE.Group = new THREE.Group();
  object.matrixAutoUpdate = false;
  object.matrix.fromArray([...AutoMovieHumanCanonicalBody.REFLECTION]);
  object.add(figure.object);

  /** The channels that the sampled face and voice move, as the compiler resolves them. */
  function channels(motion: IAutoMovieMotionSample): ReadonlyMap<AutoMovieFacialControlChannel, number> {
    const resolved: ReturnType<typeof compiler.motion.author.expression> = compiler.motion.author.expression({
      expression: motion.expression,
      ...(motion.visemes === undefined ? {} : { visemes: motion.visemes }),
      ...(motion.voiceEffort === undefined ? {} : { voiceEffort: motion.voiceEffort }),
    });
    if (!resolved.success) throw new Error(resolved.errors[0]!.reason, { cause: resolved.errors });
    const read: Map<AutoMovieFacialControlChannel, number> = new Map();
    for (const [name, weight] of resolved.value)
      if (Object.hasOwn(AutoMovieGeometryExpressionChannelsOperations.FACIAL_CHANNEL_LAYOUT, name))
        read.set(name as AutoMovieFacialControlChannel, weight);
    return read;
  }

  return {
    object,
    ready: (): Promise<void> => Promise.resolve(),
    place: ({ id, polygon, motion }: IAutoMoviePerformanceReader.ISubject): void => {
      if (polygon === null || motion === null) throw new Error(`Performer "${id}" has no polygon placements.`);
      figure.place(
        { posed: [...polygon] },
        undefined,
        AutoMovieRenderHumanCartoon.fromChannels(channels(motion)).expression,
      );
    },
    dispose: (): void => figure.dispose(),
  };
}
