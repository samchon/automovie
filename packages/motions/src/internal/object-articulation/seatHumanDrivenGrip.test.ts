import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { seatHumanDrivenGrip } from "./seatHumanDrivenGrip";

describe("seatHumanDrivenGrip", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("seats offset at drive.end and rebases any remaining inHand displacement to identity at drive.end", () => {
    const handAtEnd: IAutoMovieRigidTransform = {
      position: { x: 0.3, y: 1.0, z: 0.4 },
      rotation: identity,
    };
    const drive: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan = {
      start: 0,
      end: 2.0,
      subject: "a",
      act: "push",
      frame: (t) => ({
        position: { x: 0.3, y: 1.15, z: 0.2 * t },
        rotation: identity,
      }),
    };
    const baseGrip: IAutoMovieMotionHumanPerformanceState.IGrip = {
      subject: "a",
      side: "right",
      prop: "cart",
      start: 0,
      end: 4.0,
    };

    const simple = seatHumanDrivenGrip(baseGrip, drive, handAtEnd);
    assert.equal(simple.start, 2.0);
    assert.ok(vclose(simple.offset!.position, { x: 0, y: 0.15, z: 0 }, 1e-12));
    assert.equal(simple.inHand, undefined);

    const withInHand = seatHumanDrivenGrip(
      {
        ...baseGrip,
        inHand: (t) => ({
          position: { x: 0.1 * t, y: 0, z: 0 },
          rotation: identity,
        }),
      },
      drive,
      handAtEnd,
    );
    const atEnd = withInHand.inHand!(2.0, handAtEnd, undefined);
    const later = withInHand.inHand!(3.5, handAtEnd, undefined);
    assert.ok(vclose(atEnd.position, { x: 0, y: 0, z: 0 }, 1e-12));
    assert.ok(qclose(atEnd.rotation, identity, 1e-12));
    assert.ok(vclose(later.position, { x: 0.15, y: 0, z: 0 }, 1e-12));
  });
});
