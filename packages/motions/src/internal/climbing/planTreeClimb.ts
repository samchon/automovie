import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanTreeClimb,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type { ISupportContactPlaced } from "../support-contacts/ISupportContactPlaced";
import type {
  ISupportTrajectoryStaged,
} from "../locomotion/ISupportTrajectoryStaged";
import { planSupport } from "../support-contacts/planSupport";
import {
  supportContactPlacements,
} from "../support-contacts/supportContactPlacements";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { bindTreeClimbRoute } from "../treeClimb/bindTreeClimbRoute";
import { treeClimbDrop } from "../treeClimb/treeClimbDrop";
import { treeClimbRouteExpand } from "../treeClimb/treeClimbRouteExpand";
import type { ITree as ITreeLimbsTree } from "../treeClimb/tree-limbs/ITree";
import { read as treeLimbsRead } from "../treeClimb/tree-limbs/read";
import type { IHold as ITreeClimbRouteHold } from "../treeClimb/tree-climb-route/IHold";
import type { IStance as ITreeClimbRouteStance } from "../treeClimb/tree-climb-route/IStance";
import { up as treeClimbRouteUp } from "../treeClimb/tree-climb-route/up";
import { sit as treeClimbRouteSit } from "../treeClimb/tree-climb-route/sit";
import type { IBranch as ITreeLimbsBranch } from "../treeClimb/tree-limbs/IBranch";
import type { IRoute as ITreeClimbRouteRoute } from "../treeClimb/tree-climb-route/IRoute";

/**
 * Plan a tree climb, sit or descent on the shared support law over staged
 * points of the tree (`treeClimbRoute`). A climb starts from the feet where
 * they stand; a descent ends standing `STAND_OFF` from the bole, or hangs from
 * the lowest branch and drops (`treeClimbDrop`).
 * Parameter context: The action's context.
 * Returns: The plan.
 * If the tree has no such branch, the lowest is beyond
 * reach, or a stance overloads a branch.
 */
export function planTreeClimb(
  context: IAutoMovieMotionHumanActionContext<TreeClimbParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: TreeClimbParams = context.params;
  const departure: ITreeClimbDeparture | undefined =
    p.branch === "entered" ? enteredBranch(context, p.tree) : undefined;
  const tree: ITreeLimbsTree = treeLimbsRead(context, p.tree);
  const branch: number | undefined =
    p.branch === "entered"
      ? tree.branches.find(
          (candidate): boolean => candidate.site === departure?.site,
        )?.index
      : p.branch;
  if (branch === undefined) throw enteredBranchRefusal();
  function entered(link: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "link", link },
    })(0).position;
  }
  const hips: IAutoMovieVector3 = entered("hips");
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: hips.x - tree.bole.foot.x,
    y: 0,
    z: hips.z - tree.bole.foot.z,
  });
  const right: IAutoMovieVector3 = { x: toward.z, y: 0, z: -toward.x };
  function floor(
    side: AutoMovieHumanSide,
    at?: IAutoMovieVector3,
  ): ITreeClimbRouteHold {
    return {
      part: `${side}Foot`,
      kind: "bear",
      key: `${side}Foot@ground`,
      ground: true,
      point:
        at ??
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            tree.bole.foot,
            AutoMovieEngineVector3.scale(toward, tree.bole.radius + STAND_OFF),
          ),
          AutoMovieEngineVector3.scale(
            right,
            side === "right" ? STANCE : -STANCE,
          ),
        ),
      normal: { x: 0, y: 1, z: 0 },
    };
  }
  const ground: ITreeClimbRouteHold[] =
    p.kind === "climb"
      ? [
          floor("left", entered("leftToes")),
          floor("right", entered("rightToes")),
        ]
      : [floor("left"), floor("right")];
  const up: ITreeClimbRouteStance[] = treeClimbRouteUp(
    context.body,
    tree,
    ground,
    toward,
    branch,
  );

  let stances: ITreeClimbRouteStance[] = up;
  const drop: boolean = p.kind === "descend" && p.drop !== false;
  if (p.kind === "sit")
    stances = [up.at(-1)!, ...treeClimbRouteSit(tree, up.at(-1)!, branch)];
  else if (drop) {
    // Down to standing on the lowest branch, then hang from it.
    const down: ITreeClimbRouteStance[] = [...up].reverse();
    const stood: number = down.findIndex(
      (stance: ITreeClimbRouteStance): boolean => stance.event === "stand0",
    );
    const grip: ITreeClimbRouteStance = down.find(
      (stance: ITreeClimbRouteStance): boolean => stance.event === "grip",
    )!;
    stances = [
      ...down.slice(0, stood + 1),
      {
        holds: grip.holds.filter(
          (hold: ITreeClimbRouteHold): boolean => hold.kind === "grip",
        ),
        event: "hang",
      },
    ];
  }
  stances = treeClimbRouteExpand(stances);
  // Walk down the ascent's staged transfers, including its folded branch key.
  if (p.kind === "descend" && !drop) stances.reverse();
  if (departure !== undefined) {
    const support: ITreeLimbsBranch = tree.branches[branch]!;
    const plants: Map<ITreeClimbRouteHold, ITreeClimbRouteHold> = new Map();
    for (const hold of stances[0]!.holds) {
      if (hold.part !== "leftFoot" && hold.part !== "rightFoot") continue;
      const point: IAutoMovieVector3 = entered(
        hold.part === "leftFoot" ? "leftToes" : "rightToes",
      );
      plants.set(hold, {
        ...hold,
        key: departure[hold.part].point ?? hold.key,
        point,
        branch: {
          index: branch,
          out: AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(point, support.root),
            support.direction,
          ),
        },
      });
    }
    // Each plant keeps its placed point through the keys preceding its lift.
    stances = stances.map(
      (stance: ITreeClimbRouteStance): ITreeClimbRouteStance => ({
        ...stance,
        holds: stance.holds.map(
          (hold: ITreeClimbRouteHold): ITreeClimbRouteHold =>
            plants.get(hold) ?? hold,
        ),
      }),
    );
  }
  const route: ITreeClimbRouteRoute = bindTreeClimbRoute(
    context.body,
    tree,
    stances,
  );
  // The staged holds are in the order of the support stances' contacts, so each
  // distinct contact of the plan (by its identity, as the support planner
  // numbers them) takes the hold laid where it is set down.
  const stagedOf: (ITreeClimbRouteHold | undefined)[] = [];
  let next: number = 0;
  const placements: ReturnType<typeof supportContactPlacements> =
    supportContactPlacements(route.stances);
  for (const [i, stance] of placements.entries())
    for (const contact of stance.contacts) {
      const hold: ITreeClimbRouteHold | undefined = route.staged[next++];
      if (contact.placed === i) stagedOf[contact.identity] = hold;
    }
  const supports: Map<
    IAutoMovieMotionHumanContactWindow,
    IAutoMovieMotionHumanContactWindow.ISupport
  > = new Map();
  const source: IAutoMovieMotionHumanActionPlan = planSupport(
    { ...context, params: { stances: route.stances } },
    {
      placements,
      staged: (
        contact: ISupportContactPlaced,
      ): ISupportTrajectoryStaged | undefined => {
        const hold: ITreeClimbRouteHold | undefined =
          stagedOf[contact.identity];
        return hold === undefined
          ? undefined
          : { point: hold.point, normal: hold.normal };
      },
      observe: (
        window: IAutoMovieMotionHumanContactWindow,
        contact: ISupportContactPlaced,
      ): void => {
        const hold: ITreeClimbRouteHold | undefined =
          stagedOf[contact.identity];
        if (hold?.ground === true)
          supports.set(window, { kind: "ground", height: tree.bole.foot.y });
        else if (
          window.kind === "plant" &&
          window.support.kind === "prop" &&
          hold?.branch !== undefined
        )
          supports.set(window, {
            ...window.support,
            affordance: tree.branches[hold.branch.index]!.site,
          });
      },
    },
  );
  const plan: IAutoMovieMotionHumanActionPlan = {
    ...source,
    contacts: source.contacts.map(
      (window: IAutoMovieMotionHumanContactWindow): IAutoMovieMotionHumanContactWindow => {
        const support: IAutoMovieMotionHumanContactWindow.ISupport | undefined =
          supports.get(window);
        return support === undefined ? window : { ...window, support };
      },
    ),
  };
  if (drop) return treeClimbDrop(context, plan, tree.bole.foot.y);
  function prepareBase(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const { prepare, ...shown } = source;
    return {
      ...shown,
      base: p.kind === "sit" ? { kind: "seated" } : { kind: "standing" },
      ...(prepare === undefined
        ? {}
        : { prepare: () => prepareBase(prepare.call(source)) }),
    };
  }
  return prepareBase(plan);
}

/** The authored descent obtains its departure branch from the two entry plants. */
interface ITreeClimbFromSupport {
  kind: "descend";
  tree: string;
  branch: "entered";
  drop: false;
}

type TreeClimbParams =
  | IAutoMovieMotionHumanTreeClimb.IParams
  | ITreeClimbFromSupport;

/** The branch and named foot placements inherited at descent entry. */
interface ITreeClimbDeparture {
  site: string;
  leftFoot: IAutoMovieMotionHumanContactWindowPropSupport;
  rightFoot: IAutoMovieMotionHumanContactWindowPropSupport;
}

/** Read both plants on the common branch of the requested tree. */
function enteredBranch(
  context: IAutoMovieMotionHumanActionContext,
  tree: string,
): ITreeClimbDeparture {
  function plant(
    part: "leftFoot" | "rightFoot",
  ): IAutoMovieMotionHumanContactWindowPropSupport | undefined {
    const support: IAutoMovieMotionHumanContactWindow.ISupport | undefined =
      context.entry.supports.find(
        (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          contact.part === part && contact.kind === "plant",
      )?.support;
    return support?.kind === "prop" && support.subject === tree
      ? support
      : undefined;
  }
  const leftFoot: IAutoMovieMotionHumanContactWindowPropSupport | undefined =
    plant("leftFoot");
  const rightFoot: IAutoMovieMotionHumanContactWindowPropSupport | undefined =
    plant("rightFoot");
  const site: string | undefined = leftFoot?.affordance ?? leftFoot?.point;
  if (
    leftFoot !== undefined &&
    rightFoot !== undefined &&
    site !== undefined &&
    site === (rightFoot.affordance ?? rightFoot.point)
  )
    return { site, leftFoot, rightFoot };
  throw enteredBranchRefusal();
}

/** Refuse a descent whose feet do not share an actual branch of the named tree. */
function enteredBranchRefusal(): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "route.to",
    value: "ground",
    reason: "the descent needs both entry feet on one branch of the tree",
    fix: "stage both feet on the same branch of the named tree before descending",
  });
}

/**
 * How far from the bole's face the climber stands on the ground, metres
 * (provisional: a forearm's length).
 */
const STAND_OFF: number = 0.3;

/**
 * The feet's half spacing on the ground, metres (provisional).
 */
const STANCE: number = 0.12;
