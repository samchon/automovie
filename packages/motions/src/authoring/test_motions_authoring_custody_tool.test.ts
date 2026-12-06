import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanCustody } from "./AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * A tool declaration records the held prop's working point and line for the
 * plan, naming the holding hand from the entry when the law leaves it out.
 *
 * On an m-average performer holding a hammer, with `grip` and `face` sites, in
 * the left hand:
 *
 * 1. Declared with `tip: "face"` and `from: "grip"` and no hand, the part carries
 *    one tool record on the left hand with those sites and claims no channel.
 * 2. A tip the hammer does not declare is refused `affordance` on `point`.
 * 3. A tool the right hand is said to hold, which holds nothing, is refused
 *    `affordance` on `prop`; a prop no hand holds is refused on `prop` too.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the record, the inferred hand and the two refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Builds tool parts through the owner on a context whose left hand holds the hammer.
 * @evidence contracts/development/testing.md#independent-expectations The expected record is the stated sites on the hand the context's holds name.
 */
export async function test_motions_authoring_custody_tool(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [hammer()],
      holds: { left: "hammer" },
      carried: {
        left: {
          position: { x: 0, y: 0.02, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    },
  );
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.tool(context, {
      prop: "hammer",
      tip: "face",
      from: "grip",
    });
  TestValidator.equals("the held tool record", part.wields, {
    prop: "hammer",
    side: "left",
    tip: "face",
    from: "grip",
  });
  TestValidator.equals("no motion tracks", part.tracks.length, 0);

  refused("unknown tip", "affordance", "point", (): void => {
    AutoMovieMotionHumanCustody.tool(context, { prop: "hammer", tip: "claw" });
  });
  refused("empty right hand", "affordance", "prop", (): void => {
    AutoMovieMotionHumanCustody.tool(context, {
      prop: "hammer",
      side: "right",
      tip: "face",
    });
  });
  refused("unheld prop", "affordance", "prop", (): void => {
    AutoMovieMotionHumanCustody.tool(context, { prop: "saw", tip: "teeth" });
  });
}

/*
 * Assert a call refuses with a kind on an axis.
 */
function refused(
  title: string,
  kind: IAutoMovieMotionHumanRefusal["kind"],
  axis: string,
  call: () => void,
): void {
  try {
    call();
  } catch (error) {
    TestValidator.predicate(
      `${title}: ${kind} on ${axis}`,
      error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === kind &&
        error.axis === axis,
    );
    return;
  }
  throw new Error(`${title}: no refusal`);
}

/*
 * A hammer at the origin: its grip at the handle's end and its face 0.3 m up
 * the handle.
 */
function hammer(): IAutoMovieMotionHumanProp {
  return {
    subject: "hammer",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [
      testAffordance("grip", "handle", { x: 0, y: 0, z: 0 }),
      testAffordance("face", "handle", { x: 0, y: 0.3, z: 0 }),
    ],
  };
}
