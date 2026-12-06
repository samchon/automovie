import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeBox,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { testAffordance } from "../../../../../test/src/support/motions/testAffordance";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { custodyDepth } from "./custodyDepth";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("custodyDepth", () => {
  test("measures the prop's solid extent below a declared site's local XZ plane", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    // Box spanning y in [0, 0.24] m; grip site at y = 0.18 m -> 0.18 m lies below site.
    const box: IAutoMoviePhysicalShapeBox = {
      id: "body",
      kind: "box",
      material: "rigid",
      halfExtents: { x: 0.04, y: 0.12, z: 0.04 },
      transform: { position: { x: 0, y: 0.12, z: 0 }, rotation: ID },
    };
    const prop: IAutoMovieMotionHumanProp = {
      subject: "mug",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      points: {},
      affordances: [testAffordance("handle", "handle", { x: 0.05, y: 0.18, z: 0 })],
      shapes: [box],
    };
    const context = motionActionContext(body, {}, { props: [prop] });
    assert.ok(nclose(custodyDepth(context, { prop: "mug", site: "handle" }), 0.18, 1e-12));
  });

  test("refuses an undeclared site and lists the prop's declared affordances", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const prop: IAutoMovieMotionHumanProp = {
      subject: "mug",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      points: {},
      affordances: [testAffordance("handle", "handle", { x: 0, y: 0.1, z: 0 })],
      shapes: [],
    };
    const context = motionActionContext(body, {}, { props: [prop] });
    assert.throws(
      () => custodyDepth(context, { prop: "mug", site: "spout" }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "site" &&
        error.value === "spout",
    );
  });
});
