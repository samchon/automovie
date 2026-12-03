import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import type { treeClimbRoute } from "./treeClimbRoute";
import { treeClimbRouteForms } from "./treeClimbRouteForms";
import { treeLimbs } from "./treeLimbs";

/** Check the ordered branch loads and bind each timed stance to its placements. */
export function bindTreeClimbRoute(
  body: ITreeClimbRouteBody,
  tree: treeLimbs.ITree,
  stances: readonly treeClimbRoute.IStance[],
): treeClimbRoute.IRoute {
  const weight: number = body.massModel.mass * AutoMovieEngineGravity.STANDARD;
  const staged: treeClimbRoute.IHold[] = [];
  const out: IAutoMovieMotionHumanSupport.IStance[] = [];
  for (const { holds, event, prefer } of stances) {
    const share: number = weight / Math.max(1, holds.length);
    for (const hold of holds) {
      if (hold.branch === undefined) continue;
      const branch: treeLimbs.IBranch = tree.branches[hold.branch.index]!;
      const bound: number = treeLimbs.limit(branch, hold.branch.out);
      if (share > bound)
        throw treeLimbs.refusal(
          "branch",
          hold.branch.index,
          `branch ${hold.branch.index} bears ${bound.toFixed(0)} N ${hold.branch.out.toFixed(2)} m out, but the ${hold.part} loads it with ${share.toFixed(0)} N`,
        );
    }
    out.push({
      contacts: holds.map(
        (hold: treeClimbRoute.IHold): IAutoMovieMotionHumanSupport.IContact => ({
          part: hold.part,
          kind: hold.kind,
          target: { kind: "prop", subject: tree.subject, point: hold.key },
        }),
      ),
      duration: treeClimbRouteForms.BEAT,
      event,
      ...(prefer === undefined ? {} : { prefer }),
    });
    staged.push(...holds);
  }
  return { stances: out, staged };
}

interface ITreeClimbRouteBody {
  massModel: Pick<IAutoMovieMotionHumanBody["massModel"], "mass">;
}
