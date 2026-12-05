import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../../test/src/features/internal/nclose";
import { assert, test } from "../../../../../../test/src/support/unit";
import { AutoMovieArchetypeCart } from "../../../index";
import type { IOptions } from "./IOptions";
import type { IPlane } from "./IPlane";
import type { IPrepared } from "./IPrepared";
import { prepare } from "./prepare";

type Cart = ReturnType<typeof AutoMovieArchetypeCart.create>;
type Id = AutoMovieArchetypeCart.Affordance;

function ground(x: number, z: number): IPlane {
  return { point: { x, y: 0, z }, normal: { x: 0, y: 1, z: 0 } };
}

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

  const neutral: IPrepared<Id> = prepare(gig, "coupling", {
    type: "singleAxle",
    support,
  });
  const terrain: IPrepared<Id> = prepare(gig, "coupling", {
    type: "terrain",
    support,
    ground,
  });

  assert.equal(neutral.ground(hitch, 0, datum), datum);
  assert.ok(nclose(terrain.ground(hitch, 0, datum), 0, 1e-12));
});

test("retains the front steering pivot on a level four-wheel carriage", (): void => {
  const carriage: Cart = AutoMovieArchetypeCart.create({ kind: "carriage" });
  const support: ReturnType<typeof AutoMovieArchetypeCart.towing> =
    AutoMovieArchetypeCart.towing(carriage);
  assert.ok(support.kind === "fixedGround");

  const level: IPrepared<Id> = prepare(carriage, "coupling", {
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
    (): IPrepared<Id> =>
      prepare(carriage, "coupling", {
        type: "terrain",
        support,
        ground,
      } as unknown as IOptions<Id>),
    {
      name: "AutoMovieArchetypeRefusal",
      kind: "parameter",
      axis: "ground",
      value: "coupling",
    },
  );
});
