import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Bind a board's paired site readers, with one shared root read for rigid boards. */
export function prepareHumanBoardSites(
  board: IAutoMovieMotionHumanPropReader,
  first: string,
  second: string,
): ((film: number) => readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform]) | undefined {
  const sites: readonly IAutoMovieAffordance[] = board.prop.affordances ?? [];
  const a: IAutoMovieAffordance | undefined = sites.find(
    (site) => site.id === first,
  );
  const b: IAutoMovieAffordance | undefined = sites.find(
    (site) => site.id === second,
  );
  if (a === undefined || b === undefined) return undefined;
  if (board.prepareSite !== undefined) {
    const readA = board.prepareSite(first);
    const readB = board.prepareSite(second);
    return (film) => [readA(film), readB(film)];
  }
  const localA: IAutoMovieRigidTransform = {
    position: a.frame.translation,
    rotation: a.frame.rotation,
  };
  const localB: IAutoMovieRigidTransform = {
    position: b.frame.translation,
    rotation: b.frame.rotation,
  };
  return (film) => {
    const world = AutoMovieEngineRigidTransform.prepareCompose(
      board.frame(film),
    );
    return [world(localA), world(localB)];
  };
}
