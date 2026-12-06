import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanPlan } from "../internal/action-preparation/prepareHumanPlan";
import { prepareHumanAimPerformer } from "../internal/human-performance-aim/prepareHumanAimPerformer";
import { standingPerformanceState } from "../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Read a moving performer's region through the placed performance's aim API.
 * The authored performer moves one metre each second. The viewer catches up
 * after a quarter second of travel and reads the same pose on a backward seek.
 */
export async function test_motions_perform_aim(): Promise<void> {
  const { state, context } = await standingPerformanceState();
  const actor = state.performers[0]!;
  const other = new AutoMovieMotionHumanPerformance({
    seed: "aim",
    performers: [
      actor,
      { ...actor, subject: "other", at: { x: 3, y: 0, z: 0 } },
    ],
    composition: AutoMovieMotionHumanChain.subject("other").play({
      name: "translate",
      params: {},
      template(context: IAutoMovieMotionHumanActionContext) {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "travel", length: 1, fixed: true, event: false }],
        });
        const entry = context.entry.posture;
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: prepareHumanPlan({
            end: phases.end,
            events: [],
            contacts: [],
            posture: (time) => ({
              ...entry,
              root: { ...entry.root, x: entry.root.x + time },
            }),
          }),
          parts: [],
        });
      },
    }).node,
  });
  const region = actor.body.surfaces.regions.chin;
  const place = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(region);
  const bones = other.bones("other");
  const own = prepareHumanAimPerformer(actor.body, () => {
    throw new Error("A target on another performer should use their placed bones");
  });
  const read = other.prepareAim(
    { kind: "person", subject: "other", region: "chin" },
    own,
  );
  const placeAt = (time: number) => place(bones(time)[AutoMovieEngineBoneIndex[region.bone]]!);

  for (const [asked, earlier] of [[0.75, 0.5], [0.1, 0], [0.5, 0.25], [0.75, 0.5]] as const) {
    const actual = read(asked, context.entry.posture);
    const expected = placeAt(earlier);
    TestValidator.predicate(
      "perceived point, outward normal and authored horizontal travel at " + asked,
      vclose(actual.point, expected.point, 1e-12) &&
        vclose(actual.normal, expected.normal, 1e-12) &&
        nclose(placeAt(asked).point.x - actual.point.x, asked - earlier, 1e-12),
    );
  }
}
