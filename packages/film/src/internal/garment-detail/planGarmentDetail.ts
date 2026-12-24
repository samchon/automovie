import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieGarmentDetail as Detail,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCameraLocal } from "../camera-projection/prepareCameraLocal";
import { prepareClothFrustum } from "./prepareClothFrustum";

/** One actor on the way to its level. */
interface IRow {
  readonly given: Detail.IActor;
  readonly levels: readonly Detail.ILevel[];
  readonly center: IAutoMovieVector3;
  readonly visible: boolean;
  /** Pixels that one metre takes at the cloth's nearest place within the lookahead. */
  readonly scale: number;
  readonly held: Detail.IActorState | undefined;
  level: number;
  eased: number;
}

/** The level of an actor that has no others. */
const FULL: Detail.ILevel = { id: "full", drift: 0 };

/**
 * Choose each actor's cloth level for one frame.
 *
 * An error of `d` metres at a depth covers `d` times the picture's height over the
 * height that the lens sees there: Luebke et al., "Level of Detail for 3D Graphics"
 * (2003), section 3.3, the screen-space error of a simplified mesh. It is taken at the
 * nearest place of the actor's sphere, now or where the present motion in the camera's
 * frame leads within the lookahead, so an approach or a turn raises the level early.
 *
 * Going finer is free of delay and bound only by the number of changes in one call,
 * where the largest error goes first. Going coarser needs an error below a share of the
 * limit for some time, and takes one level at a time. An actor at the limit therefore
 * does not change back and forth.
 */
export function planGarmentDetail(
  settings: Detail,
  { camera, actors, previous, elapsed }: Detail.IProps,
): Detail.IPlan {
  const { pixels, lookahead, promotions, demotion } = settings;
  const { near, height, crop } = camera;
  const halfY: number = Math.tan(camera.fovY * Math.PI / 360);
  const window: number = crop ? crop.bottom - crop.top : 1;
  const local = prepareCameraLocal(camera.camera);
  const seen = prepareClothFrustum(camera, halfY);
  /** Pixels that one metre takes at a depth. */
  const scaleAt = (depth: number): number => height /
    (2 *
    halfY *
    window *
    Math.max(near, depth));

  const rows: IRow[] = actors.map((given): IRow => {
    const { sphere: { center: world, radius } } = given;
    const center: IAutoMovieVector3 = local(world);
    const held: Detail.IActorState | undefined = previous?.actors[given.actor];
    const way: IAutoMovieVector3 = held && elapsed > 0
      ? V.scale(V.subtract(center, held.center), lookahead / elapsed)
      : { x: 0, y: 0, z: 0 };
    const visible: boolean = seen(given, center, way);
    const listed: readonly Detail.ILevel[] | undefined = settings.levels[given.actor];
    const levels: readonly Detail.ILevel[] = listed?.length ? listed : [FULL];
    return {
      given,
      levels,
      center,
      visible,
      held,
      scale: scaleAt(-center.z - Math.max(0, way.z) - radius),
      level: Math.min(held?.level ?? 0, levels.length - 1),
      eased: 0,
    };
  });
  /** The coarsest level whose error stays within some pixels. The full cloth has none. */
  const coarsest = (
    { given, levels, visible, scale }: IRow,
    limit: number,
  ): number => {
    if (given.priority) return 0;
    if (!visible) return levels.length - 1;
    let level: number = levels.length - 1;
    while (level > 0 && levels[level]!.drift * scale > limit) --level;
    return level;
  };

  const rising: { row: IRow; level: number; error: number }[] = [];
  for (const row of rows) {
    const level: number = coarsest(row, pixels);
    if (!row.held || row.given.priority) row.level = level;
    else if (level < row.level)
      rising.push({ row, level, error: row.levels[row.level]!.drift * row.scale });
    else if (coarsest(row, pixels * demotion.share) > row.level) {
      row.eased = row.held.eased + elapsed;
      if (row.eased >= demotion.seconds) {
        ++row.level;
        row.eased = 0;
      }
    }
  }
  rising.sort(
    (a, b) => b.error - a.error || (a.row.given.actor < b.row.given.actor ? -1 : 1),
  );
  for (const { row, level } of rising.slice(0, promotions)) row.level = level;

  return {
    actors: rows.map(({ given, levels, level, center, visible }) => {
      const { sphere: { radius } } = given;
      return {
        actor: given.actor, visible, projectedPixels: 2 * radius * scaleAt(-center.z),
        level: levels[level]!.id, errorPixels: levels[level]!.drift * scaleAt(-center.z - radius),
      };
    }),
    state: { actors: Object.fromEntries(rows.map((
      { given, level, eased, center },
    ) =>
      [given.actor, { level, eased, center }])) },
  };
}
