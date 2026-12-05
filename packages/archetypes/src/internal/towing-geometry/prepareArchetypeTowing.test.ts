import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieArchetypeCart } from "../../index";
import type { IArchetypeTowingOptions } from "./IArchetypeTowingOptions";
import type { IArchetypeTowingPlane } from "./IArchetypeTowingPlane";
import type { IArchetypeTowingPrepared } from "./IArchetypeTowingPrepared";
import { prepareArchetypeTowing } from "./prepareArchetypeTowing";

type Cart = ReturnType<typeof AutoMovieArchetypeCart.create>;
type Id = AutoMovieArchetypeCart.Affordance;

/** Level ground at height zero, read wherever the axle stands. */
function ground(x: number, z: number): IArchetypeTowingPlane {
  return { point: { x, y: 0, z }, normal: { x: 0, y: 1, z: 0 } };
}

describe("ArchetypeTowing.prepare", (): void => {
  test("reads authored terrain instead of the trajectory datum under a single axle", (): void => {
    const gig: Cart = AutoMovieArchetypeCart.create({
      kind: "cart",
      model: "dennettGig",
    });
    const support: ReturnType<typeof AutoMovieArchetypeCart.towing> =
      AutoMovieArchetypeCart.towing(gig);
    assert.ok(support.kind === "singleAxle");
    const hitch: IAutoMovieVector3 = gig.affordance("coupling").frame.translation;
    const datum: number = 2;

    const neutral: IArchetypeTowingPrepared<Id> = prepareArchetypeTowing(gig, "coupling", {
      type: "singleAxle",
      support,
    });
    const terrain: IArchetypeTowingPrepared<Id> = prepareArchetypeTowing(gig, "coupling", {
      type: "terrain",
      support,
      ground,
    });

    assert.equal(neutral.ground(hitch, 0, datum), datum);
    assert.ok(Math.abs(terrain.ground(hitch, 0, datum)) <= 1e-12);
  });

  test("retains the front steering pivot on a level four-wheel carriage", (): void => {
    const carriage: Cart = AutoMovieArchetypeCart.create({ kind: "carriage" });
    const support: ReturnType<typeof AutoMovieArchetypeCart.towing> =
      AutoMovieArchetypeCart.towing(carriage);
    assert.ok(support.kind === "fixedGround");

    const level: IArchetypeTowingPrepared<Id> = prepareArchetypeTowing(carriage, "coupling", {
      type: "fixedGround",
      support,
    });

    assert.equal(level.front?.turn, "frontAxle");
    assert.deepEqual(
      level.front?.pivot,
      carriage.affordance("frontAxle").frame.translation,
    );
  });

  test("refuses authored terrain when an untyped caller supplies fixed support", (): void => {
    const carriage: Cart = AutoMovieArchetypeCart.create({ kind: "carriage" });
    const support: ReturnType<typeof AutoMovieArchetypeCart.towing> =
      AutoMovieArchetypeCart.towing(carriage);
    assert.ok(support.kind === "fixedGround");

    assert.throws(
      (): IArchetypeTowingPrepared<Id> =>
        prepareArchetypeTowing(carriage, "coupling", {
          type: "terrain",
          support,
          ground,
        } as unknown as IArchetypeTowingOptions<Id>),
      {
        name: "AutoMovieArchetypeRefusal",
        kind: "parameter",
        axis: "ground",
        value: "coupling",
      },
    );
  });
});
