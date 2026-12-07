import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanUtensilTasks } from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { prepareHumanCleaningStroke } from "./prepareHumanCleaningStroke";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareHumanCleaningStroke", () => {
  test("refuses non-positive stroke or recovery seconds and missing handle custody", async () => {
    const body = await humanFixtureBody("m-average");
    const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0.4 }, rotation: IDENTITY };
    const params: AutoMovieMotionHumanUtensilTasks.IFloorStroke = {
      tool: "vacuum",
      frame: { type: "world", transform: origin },
      ready: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      far: { position: { x: 0, y: 0, z: 0.25 }, rotation: IDENTITY },
      recovered: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      strokeSeconds: 0.5,
      recoverSeconds: 0.5,
    };

    assert.throws(
      () =>
        prepareHumanCleaningStroke(
          motionActionContext(body, { ...params, strokeSeconds: 0 }),
          "vacuum",
          "forward",
          [{ side: "right", site: "handle" }],
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter",
    );

    assert.throws(
      () =>
        prepareHumanCleaningStroke(
          motionActionContext(body, params, {
            props: [
              {
                subject: "vacuum",
                frame: origin,
                points: {},
                affordances: [],
              },
            ],
          }),
          "vacuum",
          "forward",
          [{ side: "right", site: "handle" }],
        ),
      AutoMovieMotionHumanRefusal,
    );
  });
});
