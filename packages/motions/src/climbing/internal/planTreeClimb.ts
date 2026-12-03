import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanTreeClimb,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { treeClimbDrop } from "../treeClimb/treeClimbDrop";
import { treeClimbRoute } from "../treeClimb/treeClimbRoute";
import { treeClimbRouteExpand } from "../treeClimb/treeClimbRouteExpand";
import { treeLimbs } from "../treeClimb/treeLimbs";
import { planSupport } from "../../compose/locomotion/support";
import { supportContactPlacements } from "../../compose/locomotion/supportContact";
import type { ISupportContactPlaced } from "../../compose/locomotion/supportContact";
import type { ISupportTrajectoryStaged } from "../../compose/locomotion/supportTrajectory";

/*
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
  const site: string | undefined =
    p.branch === "entered" ? enteredBranchSite(context, p.tree) : undefined;
  const tree: treeLimbs.ITree = treeLimbs.read(context, p.tree);
  const branch: number | undefined =
    p.branch === "entered"
      ? tree.branches.find((candidate): boolean => candidate.site === site)?.index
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
  ): treeClimbRoute.IHold {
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
  const ground: treeClimbRoute.IHold[] =
    p.kind === "climb"
      ? [
          floor("left", entered("leftToes")),
          floor("right", entered("rightToes")),
        ]
      : [floor("left"), floor("right")];
  const up: treeClimbRoute.IStance[] = treeClimbRoute.up(
    context.body,
    tree,
    ground,
    toward,
    branch,
  );

  let stances: treeClimbRoute.IStance[];
  let drop: boolean = false;
  if (p.kind === "climb") stances = up;
  else if (p.kind === "sit")
    stances = [up.at(-1)!, ...treeClimbRoute.sit(tree, up.at(-1)!, branch)];
  else {
    drop = p.drop !== false;
    const down: treeClimbRoute.IStance[] = [...up].reverse();
    if (drop) {
      // Down to standing on the lowest branch, then hang from it.
      const stood: number = down.findIndex(
        (stance: treeClimbRoute.IStance): boolean => stance.event === "stand0",
      );
      const grip: treeClimbRoute.IStance = down.find(
        (stance: treeClimbRoute.IStance): boolean => stance.event === "grip",
      )!;
      stances = [
        ...down.slice(0, stood + 1),
        {
          holds: grip.holds.filter(
            (hold: treeClimbRoute.IHold): boolean => hold.kind === "grip",
          ),
          event: "hang",
        },
      ];
    } else stances = down;
  }
  const route: treeClimbRoute.IRoute = treeClimbRouteExpand(
    context.body,
    tree,
    stances,
  );
  // The staged holds are in the order of the support stances' contacts, so each
  // distinct contact of the plan (by its identity, as the support planner
  // numbers them) takes the hold laid where it is set down.
  const stagedOf: (treeClimbRoute.IHold | undefined)[] = [];
  let next: number = 0;
  const placements: ReturnType<typeof supportContactPlacements> =
    supportContactPlacements(route.stances);
  for (const [i, stance] of placements.entries())
    for (const contact of stance.contacts) {
      const hold: treeClimbRoute.IHold | undefined = route.staged[next++];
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
        const hold: treeClimbRoute.IHold | undefined =
          stagedOf[contact.identity];
        return hold === undefined
          ? undefined
          : { point: hold.point, normal: hold.normal };
      },
      observe: (
        window: IAutoMovieMotionHumanContactWindow,
        contact: ISupportContactPlaced,
      ): void => {
        const hold: treeClimbRoute.IHold | undefined =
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

/** Identify the common branch site before reading the requested supporting prop. */
function enteredBranchSite(
  context: IAutoMovieMotionHumanActionContext,
  tree: string,
): string {
  function site(part: "leftFoot" | "rightFoot"): string | undefined {
    const support: IAutoMovieMotionHumanContactWindow.ISupport | undefined =
      context.entry.supports.find(
        (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          contact.part === part && contact.kind === "plant",
      )?.support;
    return support?.kind === "prop" && support.subject === tree
      ? support.affordance ?? support.point
      : undefined;
  }
  const left: string | undefined = site("leftFoot");
  if (left !== undefined && left === site("rightFoot")) return left;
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

/*
 * How far from the bole's face the climber stands on the ground, metres
 * (provisional: a forearm's length).
 */
const STAND_OFF: number = 0.3;

/*
 * The feet's half spacing on the ground, metres (provisional).
 */
const STANCE: number = 0.12;
