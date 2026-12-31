import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CART_INPUTS } from "../../../executable/cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../../../executable/cases/internal/CART_SPECIMENS";
import { cartAnimal } from "../../../executable/cases/internal/cartAnimal";
import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "../../animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCarriage } from "./AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";
import { AutoMovieArchetypeHorseCart } from "./AutoMovieArchetypeHorseCart";

function near(actual: number, expected: number, label: string, tolerance: number = 1e-9): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual}, ${expected} expected`,
  );
}

/** A point of the animal that the test carts are made to. */
function animalAt(id: string): IAutoMovieVector3 {
  const site = CART_INPUTS.cart.animal.affordances.find(
    (candidate: { readonly id: string; readonly frame: { readonly translation: IAutoMovieVector3 } }) => candidate.id === id,
  );
  assert.ok(site !== undefined, `missing point ${id}`);
  return site.frame.translation;
}

function distance(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

describe("AutoMovieArchetypeCart castors", (): void => {
  test("omits rear swivel joints on a shopping trolley when rearCastors is fixed", (): void => {
    readPart(
      AutoMovieArchetypeCart.part({ kind: "trolley", ...CART_INPUTS.trolley, rearCastors: "swivel" }),
      (trolley) => {
        trolley.port("base", {
          frontLeftSwivel: 30,
          frontRightSwivel: -30,
          rearLeftSwivel: 45,
          rearRightSwivel: -45,
        });
      },
    );
    readPart(
      AutoMovieArchetypeCart.part({ kind: "trolley", ...CART_INPUTS.trolley, rearCastors: "fixed" }),
      (trolley) => {
        trolley.port("base", { frontLeftSwivel: 30, frontRightSwivel: -30 });
      trolley.omits("rearLeftSwivel", "rearRightSwivel");
      },
    );
  });
});

describe("AutoMovieArchetypeCart of an author's own parts", (): void => {
  const handcart: AutoMovieArchetypeCart.IOwnPartParams = {
    kind: "own",
    carrier: { axles: 1, body: "bed", draught: "hands" },
    mass: 40,
    wheelDiameter: 0.7,
    track: 1.1,
    length: 1.2,
    width: 0.7,
    bedDepth: 0.25,
    gripHeight: 0.9,
    gripLength: 0.3,
    shaftSpacing: 0.55,
    shaftLength: 0.9,
  };

  test("a handcart repeats one set of spoke declarations around each axle", () => {
    const sizes: number[] = [];
    for (const spokes of [4, 8]) {
      const cart = AutoMovieArchetypeCart.part({ ...handcart, spokes });
      sizes.push(JSON.stringify(cart).length);
      const fixture = openPartFixture({ cart });
      try {
        const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("cart"));
        const wheels = appearance.parts.filter(({ id }) => /spoke\d+/.test(id));
        assert.equal(wheels.length, 2 * spokes);
        assert.ok(Math.abs(fixture.extent("cart").min.y) < 1e-9);
      } finally {
        fixture.close();
      }
    }
    assert.equal(sizes[1], sizes[0], "one digit of count changes in each course");
    refusePart(AutoMovieArchetypeCart.part({ ...handcart, spokes: 2 }), /spokes/i);
  });

  test("a handcart has a bed on one axle and shafts for the hands", (): void => {
    readPart(AutoMovieArchetypeCart.part(handcart), (cart) => {
      for (const id of ["inside", "leftGrip", "rightGrip", "coupling"])
        assert.ok(cart.sites().includes(id), `missing site ${id}`);
      cart.port("base", { leftSpin: 45, rightSpin: 45 });
      near(cart.port("leftGrip").at[0], 0.275, "left shaft", 1e-6);
      near(cart.port("leftGrip").at[1], 0.9, "grip height", 1e-6);
    });
  });

  test("a wagonette has a bench on two axles, the front one turning", (): void => {
    readPart(
      AutoMovieArchetypeCart.part({
        kind: "own",
        carrier: { axles: 2, body: "bench", back: true, dash: true },
        mass: 250,
        wheelDiameter: 1,
        frontWheelDiameter: 0.7,
        track: 1.4,
        wheelbase: 1.6,
        poleLength: 2.5,
        seatHeight: 0.95,
        footRoom: 1.8,
      }),
      (wagonette) => {
        for (const id of ["seat", "footboard"])
          assert.ok(wagonette.sites().includes(id), `missing site ${id}`);
        wagonette.port("base", { frontAxle: 5, drawbarPitch: 5, rearLeftSpin: 45 });
        wagonette.refuses({ frontAxle: 10 });
        near(wagonette.port("seat").at[1], 0.95, "seat height", 1e-6);
      },
    );
  });

  test("names the size without which its body has no outline", (): void => {
    const { width: _, ...rest } = handcart;
    refusePart(AutoMovieArchetypeCart.part(rest), /width/i);
  });
});

describe("AutoMovieArchetypeCart.harnessLines", (): void => {
  test("declares traces of the stated strap and driving lines of 14 ft by 3/4 in on each side", (): void => {
    const straps = AutoMovieArchetypeCart.harnessLines(0.014);
    assert.deepEqual(
      straps.map(({ id }) => id),
      ["trace-left", "trace-right", "line-left", "line-right"],
    );
    const lineWidth: number = (3 / 4) * AutoMovieArchetypeUnits.INCH;
    const lineLength: number = 14 * AutoMovieArchetypeUnits.FOOT;
    near(AutoMovieArchetypeCart.LINE, lineWidth, "driving line width");
    near(AutoMovieArchetypeCart.LINES, lineLength, "driving line length");
    for (const side of ["left", "right"]) {
      const trace = straps.find(({ id }) => id === `trace-${side}`)!;
      assert.equal(trace.radius, 0.014);
      assert.equal(trace.length, undefined);
      assert.deepEqual(trace.horse, [`${side}Draft`]);
      assert.equal(trace.cart, `${side}Trace`);
      const line = straps.find(({ id }) => id === `line-${side}`)!;
      near(line.radius, lineWidth / 2, `line-${side} radius`);
      near(line.length!, lineLength, `line-${side} length`);
      assert.deepEqual(line.horse, [`${side}Bit`, `${side}Ring`, `${side}Terret`]);
      assert.equal(line.cart, `${side}LineGrip`);
    }
  });

  test("runs every strap of a hitched horse back to its cart on its own side, the lines within 14 ft", (): void => {
    const fixture = openPartFixture({
      horse: AutoMovieArchetypeHorse.part({
        ...EQUID_INPUTS.horse,
        tack: EQUID_INPUTS.equipment.harness,
      }),
      cart: AutoMovieArchetypeHorseCart.part({
        ...CART_INPUTS.cart,
        model: "dennettGig",
        track: CART_SPECIMENS.dennettGig.track,
      }),
    });
    try {
      const hitch = fixture.port("horse", "hitch").at;
      const coupling = fixture.port("cart", "coupling").at;
      // The horse is hitched where its hitch lies on the cart's coupling.
      const horseAt = (id: string): readonly [number, number, number] => {
        const p = fixture.port("horse", id).at;
        return [
          p[0] + coupling[0] - hitch[0],
          p[1] + coupling[1] - hitch[1],
          p[2] + coupling[2] - hitch[2],
        ];
      };
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const trace = fixture.port("cart", `${side}Trace`).at;
        near(trace[0], sign * animalAt("leftTug").x, `${side} trace x`, 1e-6);
        near(trace[1], animalAt("leftDraft").y, `${side} trace y`, 1e-6);
        near(trace[2], CART_INPUTS.cart.singleTreeAhead, `${side} trace z`, 1e-6);
      }
      for (const strap of AutoMovieArchetypeCart.harnessLines(
        EQUID_INPUTS.equipment.harness.harness.strap,
      )) {
        const sign: number = strap.id.endsWith("left") ? 1 : -1;
        const waypoints: (readonly [number, number, number])[] = [
          ...strap.horse.map(horseAt),
          fixture.port("cart", strap.cart).at,
        ];
        let span: number = 0;
        waypoints.forEach((point, i): void => {
          assert.ok(sign * point[0] > 0, `${strap.id} stays on its side at ${i}`);
          if (i === 0) return;
          assert.ok(waypoints[i - 1]![2] > point[2], `${strap.id} runs front to back at ${i}`);
          span += distance(waypoints[i - 1]!, point);
        });
        if (strap.length !== undefined)
          assert.ok(span < strap.length, `${strap.id} takes ${span} m of ${strap.length} m`);
      }

      // The grip of a line lies along the line as it comes from the terret.
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "cart" },
          { type: "affordances" },
        ),
      );
      const dy: number = animalAt("leftTerret").y - CART_INPUTS.cart.lineGripHeight;
      const dz: number = coupling[2] - CART_INPUTS.cart.lineGripAhead;
      const rein: number = Math.hypot(dy, dz);
      for (const site of ["leftLineGrip", "rightLineGrip"]) {
        const contact = affordances.find((candidate) => candidate.id === site);
        assert.ok(contact !== undefined, `missing site ${site}`);
        assert.equal(contact.surface?.type, "line");
        near(2 * contact.surface.radius, AutoMovieArchetypeCart.LINE, `${site} line width`, 1e-6);
        const { along, out: up } = fixture.port("cart", site);
        near(along[0], 0, `${site} along x`, 1e-6);
        near(along[1], dy / rein, `${site} along y`, 1e-6);
        near(along[2], dz / rein, `${site} along z`, 1e-6);
        near(up[1], dz / rein, `${site} up y`, 1e-6);
      }
    } finally {
      fixture.close();
    }
  });

  test("a carriage holds its driving lines at the stated grips ahead of the front axle", (): void => {
    const fixture = openPartFixture({
      carriage: AutoMovieArchetypeCarriage.part({
        ...CART_INPUTS.carriage,
        model: "peters",
        wheelbase: CART_SPECIMENS.peters.wheelbase,
      }),
    });
    try {
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "carriage" },
          { type: "affordances" },
        ),
      );
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const contact = affordances.find((candidate) => candidate.id === `${side}LineGrip`);
        assert.ok(contact !== undefined, `missing site ${side}LineGrip`);
        assert.equal(contact.surface?.type, "line");
        near(2 * contact.surface.radius, AutoMovieArchetypeCart.LINE, `${side} line width`, 1e-6);
        const at = fixture.port("carriage", `${side}LineGrip`).at;
        near(at[0], (sign * CART_INPUTS.carriage.lineGripSpacing) / 2, `${side} spacing`, 1e-6);
        near(at[1], CART_INPUTS.carriage.lineGripHeight, `${side} height`, 1e-6);
        near(
          at[2],
          CART_SPECIMENS.peters.wheelbase + CART_INPUTS.carriage.lineGripAhead,
          `${side} ahead of the front axle`,
          1e-6,
        );
      }
    } finally {
      fixture.close();
    }
  });

  test("moves the single-tree traces with the animal's draft and barrel", (): void => {
    const trace = (animal: ReturnType<typeof cartAnimal>): readonly [number, number, number] => {
      let at: readonly [number, number, number] = [0, 0, 0];
      readPart(
        AutoMovieArchetypeHorseCart.part({
          ...CART_INPUTS.cart,
          model: "dennettGig",
          track: CART_SPECIMENS.dennettGig.track,
          animal,
        }),
        (cart) => {
          at = cart.port("leftTrace").at;
        },
      );
      return at;
    };
    const [x, y] = trace(
      cartAnimal({
        leftDraft: { y: animalAt("leftDraft").y + 0.08 },
        leftTug: { x: animalAt("leftTug").x + 0.025 },
      }),
    );
    near(y, animalAt("leftDraft").y + 0.08, "a higher draft raises the trace", 1e-6);
    near(x, animalAt("leftTug").x + 0.025, "a wider barrel widens the single tree", 1e-6);
  });
});
