import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingCoupling,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { AskedDirection } from "../statement-measuring/AskedDirection";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { askSurfaces } from "../statement-measuring/askSurfaces";
import { tellMeasured } from "../statement-measuring/tellMeasured";
import type { IStatedTie } from "./IStatedTie";
import { resolveTie } from "./resolveTie";

/**
 * Read from a stated tie what it asks of a pose while it keeps its state.
 *
 * A tie that is engaged asks for the bounds that it has then, and one that is not asks for
 * nothing. One that remembers something and comes without its state is left out, and that is told.
 */
export function askTie(
  { staging, tied = [] }: Pick<AutoMovieKinematicsStatementMeasuring.IProps, "staging" | "tied">,
  number: number,
  statement: AutoMovieResolvedNumbers<IAutoMovieStagingCoupling>,
  findings: StagedFinding[],
): readonly StatementAsk[] {
  const tie: IStatedTie = resolveTie(staging, {
    ...staging.statements[number]!,
    statement,
  });
  const holds: IHold[] = [];
  for (const [index, one] of tie.members.entries()) {
    if (one.type === "coordinate") continue;
    const relation: IAutoMovieResolvedStatement =
      staging.statements[one.relation]!;
    if (relation.statement.type !== "relation") {
      findings.push(
        tellMeasured(
          number,
          "conflict",
          "A relation whose direction is tied",
          `"${relation.statement.id}" is no relation, so it has no direction between two frames, and the coupling ties nothing.`,
          "Name a relation.",
        ),
      );
      return [];
    }
    const directions: readonly AskedDirection[] = Array.from(
      { length: 6 },
      (_, axis): AskedDirection => (axis === one.direction ? NOTHING : null),
    );
    // How far a round surface has slipped is no place between both frames, so the frame counts.
    const surfaces = relation.statement.meet !== "surfaces"
      ? null
      : one.direction === 1
        ? askSurfaces(staging, relation, one.relation, directions, [], findings)
            .surfaces
        : { from: -1, height: null, rolls: null };
    holds.push({
      member: index,
      direction: one.direction,
      ask: {
        type: "hold",
        a: relation.frames[0]!,
        b: relation.frames[1]!,
        surfaces,
        directions,
        tolerance: staging.staging.tolerance,
      },
    });
  }

  const held = tied.find((one) => one.statement === number);
  if (held === undefined && tie.changes) {
    findings.push(
      tellMeasured(
        number,
        "missing",
        "What the tie remembers at this second",
        "The tie binds for a while, from the place that it finds or one way, and what it remembers of the movement before is not given, so the pose does not keep it.",
        "Follow the movement since the begin of the coupling, and hand on what the tie remembers.",
      ),
    );
    return [];
  }
  const law = held === undefined
    ? tie.rig.couplings[0]!
    : held.state.engaged
      ? Room.engageTies(tie.rig, [held.state]).couplings[0]!
      : null;
  return [
    {
      type: "tie",
      tie,
      holds,
      law: law as Extract<StatementAsk, { readonly type: "tie" }>["law"],
      around: held?.values ?? null,
    },
  ];
}

type IHold = Extract<StatementAsk, { readonly type: "tie" }>["holds"][number];

const NOTHING: AskedDirection = {
  type: "range",
  least: 0,
  most: 0,
  leastRate: 0,
  mostRate: 0,
};
