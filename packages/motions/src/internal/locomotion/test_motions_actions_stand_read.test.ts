import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStand,
  IAutoMovieRandom,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareStand } from "./prepareStand";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";

/**
 * The standing reader used by route and door plans keeps its support's clock
 * and prepares sway only for a stance that uses it.
 *
 * Scenarios:
 *
 * 1. A zero-sway stance follows a support translating from film second 7.
 *    Projected reads at the action start reuse the prepared support frame.
 * 2. After the settle, the projected root moves exactly by the support's
 *    translation and agrees with the full reader on a shuffled seek.
 * 3. A planner given sway binds one pair of indexed streams before preparing
 *    two durations, and every read at the same action second repeats.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the live support clock and sway demand.
 * @evidence contracts/development/testing.md#behavioral-verification Supplies typed moving-support and keyed-random inputs to the standing planner used by door and route compositions, then reads full and projected root channels.
 * @evidence contracts/development/testing.md#independent-expectations The authored support speed fixes the root displacement after settling. The projected opening and closing poses are compared to the full reader on the same clock.
 */
export async function test_motions_actions_stand_read(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const offset: number = 7;
  const rate: number = 0.4;
  const seen: number[] = [];
  const platform = AutoMovieMotionHumanObject.prop(
    "platform",
    {},
    { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
    (t) => {
      seen.push(t);
      return { at: { x: rate * (t - offset), y: 0, z: 0 }, yaw: 0 };
    },
  );
  const context = motionActionContext<IAutoMovieMotionHumanStand.IParams>(
    body,
    { on: { prop: platform.subject }, sway: 0 },
    { props: [platform], offset },
  );
  const streams: string[] = [];
  const observe: IAutoMovieMotionHumanActionContext["random"] =
    (channel: string): IAutoMovieRandom => {
      streams.push(channel);
      return context.random(channel);
    };
  seen.length = 0;
  const plan = prepareStand({ ...context, random: observe })(1);
  const root = plan.preparePosture!(["root"]);
  TestValidator.predicate(
    "the disabled sway has no stream and opening reads reuse the bound frame",
    vclose(root(0).root, context.entry.posture.root) &&
      vclose(root(0).root, context.entry.posture.root) &&
      streams.length === 0 &&
      seen.length === 1 && seen[0] === offset,
  );

  const final = root(1).root;
  const earlier = root(0.75).root;
  TestValidator.predicate(
    "the settled root follows the support at film seconds 7.75 and 8",
    nclose(final.x - earlier.x, rate * 0.25, 1e-9) &&
      vclose(root(1).root, final, 1e-9) &&
      vclose(plan.posture(0.75).root, earlier, 1e-9) &&
      vclose(plan.posture(1).root, final, 1e-9),
  );

  const bind = prepareStand({
    ...context,
    params: { sway: 0.01 },
    random: observe,
  });
  const short = bind(0.8).preparePosture!(["root"]);
  const long = bind(1.2).preparePosture!(["root"]);
  const first = short(0.3).root;
  const second = long(0.7).root;
  TestValidator.predicate(
    "the duration readers share the indexed streams and replay independently",
    streams.join(",") === "swayX,swayZ" &&
      vclose(short(0.3).root, first, 1e-9) &&
      vclose(long(0.7).root, second, 1e-9),
  );
}
