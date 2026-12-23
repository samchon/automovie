import assert from "node:assert/strict";
import { test } from "vitest";

import { planDoctorTimes } from "./planDoctorTimes";

const FRAMES: readonly number[] = Array.from(
  { length: 40 },
  (_: unknown, index: number): number => index / 4,
);

test("takes the first and last frame and the first frame that shows each moment", (): void => {
  assert.deepEqual(
    planDoctorTimes(
      {
        actionEvents: [
          { seconds: 6.1, performer: "crane", action: "swing", name: "stop" },
        ],
        instants: [
          { seconds: 6.2, label: "same frame" },
          { seconds: 2, label: "on a frame" },
        ],
        cut: {
          entries: [{ entry: 0, shot: "a", start: 0, played: 99, offset: 0 }],
          runtime: 99,
        },
      },
      FRAMES,
    ),
    { seconds: [0, 2, 6.25, 9.75], omitted: 0 },
  );
});

test("inspects a scene without a second frame once", (): void => {
  assert.deepEqual(planDoctorTimes({}, []), { seconds: [0], omitted: 0 });
  assert.deepEqual(planDoctorTimes({}, [0]), { seconds: [0], omitted: 0 });
});

test("spreads a limited number of frames over the whole and counts the rest", (): void => {
  const times: ReturnType<typeof planDoctorTimes> = planDoctorTimes(
    {
      instants: FRAMES.map((seconds: number): { seconds: number; label: string } => ({
        seconds,
        label: String(seconds),
      })),
    },
    FRAMES,
    4,
  );
  assert.deepEqual(times, { seconds: [0, 3.25, 6.5, 9.75], omitted: 36 });
});
