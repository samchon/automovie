import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelPublication,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { CART_INPUTS } from "../../../executable/cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../../../executable/cases/internal/CART_SPECIMENS";
import { cartAnimal } from "../../../executable/cases/internal/cartAnimal";
import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "../../animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCarriage } from "./AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";
import { AutoMovieArchetypeHorseCart } from "./AutoMovieArchetypeHorseCart";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function near(actual: number, expected: number, label: string, tolerance: number = 1e-9): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual}, ${expected} expected`,
  );
}

function siteOf(model: IAutoMovieModelPublication.IRest, id: string) {
  const site = model.affordances.find((candidate) => candidate.id === id);
  assert.ok(site !== undefined, `missing site ${id}`);
  return site;
}

/** A point of the animal that the test carts are made to. */
function animalAt(id: string): IAutoMovieVector3 {
  const site = CART_INPUTS.cart.animal.affordances.find((candidate) => candidate.id === id);
  assert.ok(site !== undefined, `missing point ${id}`);
  return site.frame.translation;
}

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

describe("AutoMovieArchetypeCart castors", (): void => {
  test("omits rear swivel joints on a shopping trolley when rearCastors is fixed", (): void => {
    const swivels = (rearCastors: "swivel" | "fixed"): string[] =>
      requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeCart.create({ kind: "trolley", ...CART_INPUTS.trolley, rearCastors }, 7),
        ),
      ).model.affordances
        .filter(({ id }) => id.endsWith("Swivel"))
        .map(({ id }) => id)
        .sort();
    assert.deepEqual(swivels("swivel"), [
      "frontLeftSwivel",
      "frontRightSwivel",
      "rearLeftSwivel",
      "rearRightSwivel",
    ]);
    assert.deepEqual(swivels("fixed"), ["frontLeftSwivel", "frontRightSwivel"]);
  });
});

describe("AutoMovieArchetypeCart of an author's own parts", (): void => {
  const handcart: AutoMovieArchetypeCart.IOwnParams = {
    kind: "own",
    name: "handcart",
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

  test("a handcart has a bed on one axle and shafts for the hands", (): void => {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeCart.create(handcart)),
    );
    for (const id of ["inside", "leftGrip", "rightGrip", "leftSpin", "rightSpin", "coupling"])
      siteOf(model, id);
    near(siteOf(model, "leftGrip").frame.translation.x, 0.275, "left shaft");
    near(siteOf(model, "leftGrip").frame.translation.y, 0.9, "grip height");
  });

  test("a wagonette has a bench on two axles, the front one turning", (): void => {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCart.create({
          kind: "own",
          name: "wagonette",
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
      ),
    );
    for (const id of ["seat", "footboard", "frontAxle", "drawbarPitch", "rearLeftSpin"])
      siteOf(model, id);
    near(siteOf(model, "seat").frame.translation.y, 0.95, "seat height");
  });

  test("names the size without which its body has no outline", (): void => {
    const { width: _, ...rest } = handcart;
    const faults = requireDrawnFaults(
      compiler.model.compile(AutoMovieArchetypeCart.create(rest)),
      "handcart",
    );
    assert.ok(faults.some(({ segments }) => segments.at(-1) === "width"), JSON.stringify(faults));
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
    const horse = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, tack: EQUID_INPUTS.equipment.harness }, 7),
      ),
    ).model;
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHorseCart.create(
          { ...CART_INPUTS.cart, model: "dennettGig", measurements: CART_SPECIMENS },
          7,
        ),
      ),
    );
    const cart = publication.model;
    const hitch = siteOf(horse, "hitch").frame.translation;
    const coupling = siteOf(cart, "coupling").frame.translation;
    // The horse is hitched where its hitch lies on the cart's coupling.
    const horseAt = (id: string): IAutoMovieVector3 => {
      const p = siteOf(horse, id).frame.translation;
      return {
        x: p.x + coupling.x - hitch.x,
        y: p.y + coupling.y - hitch.y,
        z: p.z + coupling.z - hitch.z,
      };
    };
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const trace = siteOf(cart, `${side}Trace`).frame.translation;
      near(trace.x, sign * animalAt("leftTug").x, `${side} trace x`);
      near(trace.y, animalAt("leftDraft").y, `${side} trace y`);
      near(trace.z, CART_INPUTS.cart.singleTreeAhead, `${side} trace z`);
    }
    for (const strap of AutoMovieArchetypeCart.harnessLines(EQUID_INPUTS.equipment.harness.harness.strap)) {
      const sign: number = strap.id.endsWith("left") ? 1 : -1;
      const waypoints: IAutoMovieVector3[] = [
        ...strap.horse.map(horseAt),
        siteOf(cart, strap.cart).frame.translation,
      ];
      let span: number = 0;
      waypoints.forEach((point, i): void => {
        assert.ok(sign * point.x > 0, `${strap.id} stays on its side at ${i}`);
        if (i === 0) return;
        assert.ok(waypoints[i - 1]!.z > point.z, `${strap.id} runs front to back at ${i}`);
        span += distance(waypoints[i - 1]!, point);
      });
      if (strap.length !== undefined)
        assert.ok(span < strap.length, `${strap.id} takes ${span} m of ${strap.length} m`);
    }

    // The grip of a line lies along the line as it comes from the terret.
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["direction", "site"], sites: ["leftLineGrip", "rightLineGrip"] }),
    );
    const dy: number = animalAt("leftTerret").y - CART_INPUTS.cart.lineGripHeight;
    const dz: number = coupling.z - CART_INPUTS.cart.lineGripAhead;
    const rein: number = Math.hypot(dy, dz);
    for (const site of ["leftLineGrip", "rightLineGrip"]) {
      near(siteOf(cart, site).aperture!, AutoMovieArchetypeCart.LINE, `${site} aperture`);
      const [along, up] = (["x", "y"] as const).map((axis) =>
        requireArchetypeFixture(reader.read({ type: "direction", state: {}, from: { site, axis } })).unit,
      );
      near(along!.x, 0, `${site} along x`);
      near(along!.y, dy / rein, `${site} along y`);
      near(along!.z, dz / rein, `${site} along z`);
      near(up!.y, dz / rein, `${site} up y`);
    }
  });

  test("a carriage holds its driving lines at the stated grips ahead of the front axle", (): void => {
    const carriage = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCarriage.create({ ...CART_INPUTS.carriage, measurements: CART_SPECIMENS }, 7),
      ),
    ).model;
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const { aperture, frame } = siteOf(carriage, `${side}LineGrip`);
      near(aperture!, AutoMovieArchetypeCart.LINE, `${side} aperture`);
      near(frame.translation.x, (sign * CART_INPUTS.carriage.lineGripSpacing) / 2, `${side} spacing`);
      near(frame.translation.y, CART_INPUTS.carriage.lineGripHeight, `${side} height`);
      near(
        frame.translation.z,
        carriage.dimensions.wheelbase! + CART_INPUTS.carriage.lineGripAhead,
        `${side} ahead of the front axle`,
      );
    }
  });

  test("moves the single-tree traces with the animal's draft and barrel", (): void => {
    const trace = (animal: ReturnType<typeof cartAnimal>): IAutoMovieVector3 =>
      siteOf(
        requireArchetypeFixture(
          compiler.model.compile(
            AutoMovieArchetypeHorseCart.create(
              { ...CART_INPUTS.cart, model: "dennettGig", measurements: CART_SPECIMENS, animal },
              7,
            ),
          ),
        ).model,
        "leftTrace",
      ).frame.translation;
    const { x, y } = trace(
      cartAnimal({
        leftDraft: { y: animalAt("leftDraft").y + 0.08 },
        leftTug: { x: animalAt("leftTug").x + 0.025 },
      }),
    );
    near(y, animalAt("leftDraft").y + 0.08, "a higher draft raises the trace");
    near(x, animalAt("leftTug").x + 0.025, "a wider barrel widens the single tree");
  });
});
