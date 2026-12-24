import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectDoctorScene } from "./inspectDoctorScene";

type IRender = Parameters<typeof inspectDoctorScene>[1];

test("reports a fault that begins late once and every check that did not run", async (): Promise<void> => {
  const lines: string[] = [];
  const success: boolean = await inspectDoctorScene(
    SCENE,
    render((seconds: number): IAutoMovieInspectionDiagnostics => ({
      scope: "film",
      time: { filmTime: seconds },
      findings:
        seconds < 12
          ? []
          : [
              {
                check: "collision",
                key: "chair/wall",
                code: "crossing",
                paths: ["chair", "wall"],
                category: "error",
                confidence: "confirmed",
                message: "passes through",
                witness: {},
              },
            ],
      coverage: ["a", "b", "c", "d", "e", "f"].map(
        (key: string): IAutoMovieInspectionDiagnostics.ICoverage => ({
          check: "collision",
          key,
          required: false,
          success: false,
          type: "unsupported",
          reason: "no-volume",
        }),
      ),
    })),
    { seconds: [0, 12, 13], omitted: 7 },
    (line: string): void => {
      lines.push(line);
    },
  );
  assert.equal(success, false);
  assert.deepEqual(lines, [
    "inspected 3 frames from 0 s to 13 s; 7 more were left out, name them with --time or --every",
    "crossing chair, wall passes through (12 s to 13 s, 2 frames)",
    "not checked: collision unsupported: no-volume 6 items: a; b; c; d; e; ...",
  ]);
});

test("groups checks that did not run by the code of their cause", async (): Promise<void> => {
  const lines: string[] = [];
  await inspectDoctorScene(
    SCENE,
    render((seconds: number): IAutoMovieInspectionDiagnostics => ({
      scope: "film",
      time: { filmTime: seconds },
      findings: [],
      coverage: [
        { key: "a", code: "open-surface", reason: "a has 3 open edges" },
        { key: "b", code: "open-surface", reason: "b has 5 open edges" },
        { key: "c", reason: "c was left out" },
        { key: "d", reason: "d was left out" },
      ].map(
        (cause): IAutoMovieInspectionDiagnostics.ICoverage => ({
          check: "collision",
          required: false,
          success: false,
          type: "unsupported",
          ...cause,
        }),
      ),
    })),
    { seconds: [0], omitted: 0 },
    (line: string): void => {
      lines.push(line);
    },
  );
  assert.deepEqual(lines.slice(1), [
    "not checked: collision unsupported: a has 3 open edges 2 items: a; b",
    "not checked: collision unsupported: c was left out 1 item: c",
    "not checked: collision unsupported: d was left out 1 item: d",
  ]);
});

test("refuses a scene that cannot be inspected", async (): Promise<void> => {
  const lines: string[] = [];
  assert.equal(
    await inspectDoctorScene(
      SCENE,
      render((): undefined => undefined),
      { seconds: [0], omitted: 0 },
      (line: string): void => {
        lines.push(line);
      },
    ),
    false,
  );
  assert.match(lines[0]!, /no placed inspection reader/u);
});

const SCENE: IAutoMovieRenderDrawScene = {
  seek: async (): Promise<void> => {},
} as unknown as IAutoMovieRenderDrawScene;

function render(
  read: (seconds: number) => IAutoMovieInspectionDiagnostics | undefined,
): IRender {
  return {
    AutoMovieRenderDraw: {
      observeAutoMoviePlacedInspection: (
        _scene: IAutoMovieRenderDrawScene,
        seconds: number,
      ): IAutoMovieInspectionDiagnostics | undefined => read(seconds),
    },
    AutoMovieRenderDelivery: {
      isBlockingInspectionFinding: (): boolean => true,
      isUnresolvedRequiredCoverage: ({
        required,
      }: IAutoMovieInspectionDiagnostics.ICoverage): boolean => required,
    },
  } as unknown as IRender;
}
