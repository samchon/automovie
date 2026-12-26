import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelPublication,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { CART_INPUTS } from "../../../executable/cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../../../executable/cases/internal/CART_SPECIMENS";
import { cartAnimal } from "../../../executable/cases/internal/cartAnimal";
import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "../../animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCarriage } from "./AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot } from "./AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart } from "./AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber } from "./AutoMovieArchetypeLimber";
import { AutoMovieArchetypeRickshaw } from "./AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeShoppingTrolley } from "./AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon } from "./AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelbarrow } from "./AutoMovieArchetypeWheelbarrow";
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

type Form = {
  name: string;
  kind: AutoMovieArchetypeCart.Kind;
  create: (params: { location?: IAutoMovieCompilerLocation; id?: string; mass?: number }, seed?: number) => ReturnType<typeof AutoMovieArchetypeCart.create>;
};

const FORMS: readonly Form[] = [
  { name: "carriage", kind: "carriage", create: AutoMovieArchetypeCarriage.create },
  { name: "chariot", kind: "chariot", create: AutoMovieArchetypeChariot.create },
  { name: "horse cart", kind: "cart", create: AutoMovieArchetypeHorseCart.create },
  { name: "limber", kind: "limber", create: AutoMovieArchetypeLimber.create },
  { name: "rickshaw", kind: "rickshaw", create: AutoMovieArchetypeRickshaw.create },
  { name: "shopping trolley", kind: "trolley", create: AutoMovieArchetypeShoppingTrolley.create },
  { name: "wagon", kind: "wagon", create: AutoMovieArchetypeWagon.create },
  { name: "wheelbarrow", kind: "wheelbarrow", create: AutoMovieArchetypeWheelbarrow.create },
];

describe("AutoMovieArchetypeCart forms", (): void => {
  for (const form of FORMS)
    test(`a ${form.name} selects its cart kind, keeps identity and satisfies the shared model laws`, (): void => {
      const params = {
        id: "vehicle",
        ...CART_INPUTS[form.kind],
        measurements: CART_SPECIMENS,
      };
      const direct = compiler.model.compile(
        AutoMovieArchetypeCart.create({ kind: form.kind, ...params }, 7),
      );
      const wrapped = compiler.model.compile(form.create({ ...params }, 7));      assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
      assert.equal(wrapped.value.model.id, "vehicle");
      assert.deepEqual(wrapped.value.model.parts, direct.value.model.parts);
      assert.deepEqual(wrapped.value.model.dimensions, direct.value.model.dimensions);
      assert.deepEqual(wrapped.value.model.affordances, direct.value.model.affordances);
      assert.deepEqual(inspectArchetypeModel(compiler, wrapped.value), []);
      const faulty = compiler.model.compile(form.create({ ...params, mass: -1 }, 7));
      const faults = requireDrawnFaults(faulty, `${form.name}`);
      assert.ok(
        faults.some(
          ({ segments }) => segments.at(-1) === "mass",
        ),
        JSON.stringify(faults),
      );
      const placed = requireArchetypeFixture(wrapped).model;
      assert.ok(placed.masses !== null || placed.properties !== null);
    });

  test("omits rear swivel joints on a shopping trolley when rearCastors is fixed", (): void => {
    const swivel = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCart.create({
          kind: "trolley",
          ...CART_INPUTS.trolley,
          rearCastors: "swivel",
        }, 7),
      ),
    ).model;
    const fixed = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCart.create({
          kind: "trolley",
          ...CART_INPUTS.trolley,
          rearCastors: "fixed",
        }, 7),
      ),
    ).model;
    const swivels = (model: IAutoMovieModelPublication.IRest): string[] =>
      model.affordances
        .filter(({ id }) => id.endsWith("Swivel"))
        .map(({ id }) => id)
        .sort();
    assert.deepEqual(swivels(swivel), [
      "frontLeftSwivel",
      "frontRightSwivel",
      "rearLeftSwivel",
      "rearRightSwivel",
    ]);
    assert.deepEqual(swivels(fixed), ["frontLeftSwivel", "frontRightSwivel"]);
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
  test("declares the paired traces and 14 ft 3/4 in driving lines as fresh descriptors", (): void => {
    const first = AutoMovieArchetypeCart.harnessLines(0.014);
    const second = AutoMovieArchetypeCart.harnessLines(0.018);
    assert.notEqual(first, second);
    assert.deepEqual(
      first.map(({ id }) => id),
      ["trace-left", "trace-right", "line-left", "line-right"],
    );

    const expectedLineRadius: number = (3 / 8) * AutoMovieArchetypeUnits.INCH;
    const expectedLineLength: number = 14 * AutoMovieArchetypeUnits.FOOT;
    near(AutoMovieArchetypeCart.LINE, 2 * expectedLineRadius, "driving line width");
    near(AutoMovieArchetypeCart.LINES, expectedLineLength, "driving line length");

    const byId = new Map(first.map((strap) => [strap.id, strap]));
    const secondById = new Map(second.map((strap) => [strap.id, strap]));
    for (const [side, title] of [
      ["left", "Left"],
      ["right", "Right"],
    ] as const) {
      const trace = byId.get(`trace-${side}`)!;
      assert.equal(trace.radius, 0.014);
      assert.equal(secondById.get(`trace-${side}`)!.radius, 0.018);
      assert.equal(trace.length, undefined);
      assert.deepEqual(trace.horse, [`${side}Draft`]);
      assert.equal(trace.cart, `${side}Trace`);

      const line = byId.get(`line-${side}`)!;
      near(line.radius, expectedLineRadius, `line-${side} radius`);
      near(line.length!, expectedLineLength, `line-${side} length`);
      assert.deepEqual(line.horse, [`${side}Bit`, `${side}Ring`, `${side}Terret`]);
      assert.equal(line.cart, `${side}LineGrip`);
      assert.ok(title.length > 0);
    }
  });

  test("resolves every named horse and cart site with mirrored, front-to-back hitched geometry within 14 ft", (): void => {
    const straps = AutoMovieArchetypeCart.harnessLines(EQUID_INPUTS.equipment.harness.harness.strap);
    for (const tack of ["harness", "both"] as const) {
      const horsePub = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeHorse.create(
            { ...EQUID_INPUTS.horse, tack: EQUID_INPUTS.equipment[tack] },
            7,
          ),
        ),
      );
      const horse = horsePub.model;
      const horseHitch = siteOf(horse, "hitch").frame.translation;

      for (const model of ["multiUse", "dennettGig"] as const) {
        const cartPub = requireArchetypeFixture(
          compiler.model.compile(
            AutoMovieArchetypeHorseCart.create(
              {
                ...CART_INPUTS.cart,
                model,
                measurements: CART_SPECIMENS,
              },
              7,
            ),
          ),
        );
        const cart = cartPub.model;
        const cartCoupling = siteOf(cart, "coupling").frame.translation;
        // Hitch the horse to the cart by aligning horse.hitch with cart.coupling.
        const shift: IAutoMovieVector3 = {
          x: cartCoupling.x - horseHitch.x,
          y: cartCoupling.y - horseHitch.y,
          z: cartCoupling.z - horseHitch.z,
        };
        const horseAt = (id: string): IAutoMovieVector3 => {
          const p = siteOf(horse, id).frame.translation;
          return { x: p.x + shift.x, y: p.y + shift.y, z: p.z + shift.z };
        };

        // Every named waypoint exists and pairs mirror across X = 0.
        const traceLeft = straps.find(({ id }) => id === "trace-left")!;
        const traceRight = straps.find(({ id }) => id === "trace-right")!;
        const lineLeft = straps.find(({ id }) => id === "line-left")!;
        const lineRight = straps.find(({ id }) => id === "line-right")!;

        const leftDraft = horseAt(traceLeft.horse[0]!);
        const rightDraft = horseAt(traceRight.horse[0]!);
        const leftTrace = siteOf(cart, traceLeft.cart).frame.translation;
        const rightTrace = siteOf(cart, traceRight.cart).frame.translation;

        const halfBarrel: number = animalAt("leftTug").x;
        const draftHeight: number = animalAt("leftDraft").y;
        near(leftTrace.x, halfBarrel, `${tack}/${model} leftTrace x`);
        near(rightTrace.x, -halfBarrel, `${tack}/${model} rightTrace x`);
        near(leftTrace.y, draftHeight, `${tack}/${model} leftTrace y`);
        near(rightTrace.y, draftHeight, `${tack}/${model} rightTrace y`);
        near(leftTrace.z, CART_INPUTS.cart.singleTreeAhead, `${tack}/${model} leftTrace z`);
        near(rightTrace.z, CART_INPUTS.cart.singleTreeAhead, `${tack}/${model} rightTrace z`);
        assert.ok(leftDraft.x > 0 && rightDraft.x < 0, `${tack}/${model} draft sides`);
        near(leftDraft.x, -rightDraft.x, `${tack}/${model} draft mirror x`);
        near(leftDraft.y, rightDraft.y, `${tack}/${model} draft mirror y`);
        near(leftDraft.z, rightDraft.z, `${tack}/${model} draft mirror z`);
        assert.ok(
          leftDraft.z > leftTrace.z,
          `${tack}/${model} draft (${leftDraft.z}) stands ahead of single-tree trace (${leftTrace.z})`,
        );

        const cartReader = requireArchetypeFixture(
          compiler.model.prepare(cartPub, {
            tables: ["direction", "site"],
            sites: ["leftLineGrip", "rightLineGrip", "leftTrace", "rightTrace"],
          }),
        );

        for (const [side, sign, strap] of [
          ["left", 1, lineLeft],
          ["right", -1, lineRight],
        ] as const) {
          const waypoints: IAutoMovieVector3[] = [
            ...strap.horse.map(horseAt),
            siteOf(cart, strap.cart).frame.translation,
          ];
          for (const point of waypoints)
            assert.ok(
              sign * point.x > 0,
              `${tack}/${model} ${strap.id} stays on its ${side} side`,
            );
          for (let i: number = 1; i < waypoints.length; ++i)
            assert.ok(
              waypoints[i - 1]!.z > waypoints[i]!.z,
              `${tack}/${model} ${strap.id} runs front-to-back at step ${i}`,
            );

          let span: number = 0;
          for (let i: number = 1; i < waypoints.length; ++i)
            span += distance(waypoints[i - 1]!, waypoints[i]!);
          assert.ok(
            span > 0 && span < strap.length!,
            `${tack}/${model} ${strap.id} path (${span.toFixed(3)} m) fits inside 14 ft (${strap.length!.toFixed(3)} m)`,
          );

          const grip = siteOf(cart, strap.cart);
          near(grip.aperture!, 2 * strap.radius, `${tack}/${model} ${strap.cart} aperture matches rein width`);
          const up = requireArchetypeFixture(
            cartReader.read({ type: "direction", state: {}, from: { site: strap.cart, axis: "y" } }),
          ).unit;
          const along = requireArchetypeFixture(
            cartReader.read({ type: "direction", state: {}, from: { site: strap.cart, axis: "x" } }),
          ).unit;
          const dy: number =
            animalAt("leftTerret").y - CART_INPUTS.cart.lineGripHeight;
          const dz: number =
            cartCoupling.z - CART_INPUTS.cart.lineGripAhead;
          const reinSpan: number = Math.hypot(dy, dz);
          near(along.x, 0, `${tack}/${model} ${strap.cart} along x`);
          near(along.y, dy / reinSpan, `${tack}/${model} ${strap.cart} along y`);
          near(along.z, dz / reinSpan, `${tack}/${model} ${strap.cart} along z`);
          near(
            up.x * along.x + up.y * along.y + up.z * along.z,
            0,
            `${tack}/${model} ${strap.cart} orthonormal frame`,
          );
          near(up.y, dz / reinSpan, `${tack}/${model} ${strap.cart} up y`);
        }

        const leftGrip = siteOf(cart, lineLeft.cart).frame.translation;
        const rightGrip = siteOf(cart, lineRight.cart).frame.translation;
        near(leftGrip.x, -rightGrip.x, `${tack}/${model} line grip mirror x`);
        near(leftGrip.y, rightGrip.y, `${tack}/${model} line grip mirror y`);
        near(leftGrip.z, rightGrip.z, `${tack}/${model} line grip mirror z`);

        // Reading harness sites across forward, reversed and shuffled wheel spins
        // keeps identical rest frames and responds only to dependent edits.
        const identity = {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        };
        const restTrace = requireArchetypeFixture(
          cartReader.read({ type: "site", id: "leftTrace", state: {}, placement: identity }),
        ).frame;
        for (const angle of [30, 90, 0, -45, 30, 0]) {
          const read = requireArchetypeFixture(
            cartReader.read({
              type: "site",
              id: "leftTrace",
              state: { leftSpin: [angle], rightSpin: [-angle] },
              placement: identity,
            }),
          ).frame;
          near(read.translation.x, restTrace.translation.x, "spin-invariant trace x");
          near(read.translation.y, restTrace.translation.y, "spin-invariant trace y");
          near(read.translation.z, restTrace.translation.z, "spin-invariant trace z");
        }
      }
    }

    // Carriages also expose mirrored driving-line grips whose aperture matches LINE.
    const carriage = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCarriage.create(
          { ...CART_INPUTS.carriage, measurements: CART_SPECIMENS },
          7,
        ),
      ),
    ).model;
    const leftCarriageGrip = siteOf(carriage, "leftLineGrip");
    const rightCarriageGrip = siteOf(carriage, "rightLineGrip");
    near(leftCarriageGrip.aperture!, AutoMovieArchetypeCart.LINE, "carriage leftLineGrip aperture");
    near(rightCarriageGrip.aperture!, AutoMovieArchetypeCart.LINE, "carriage rightLineGrip aperture");
    near(leftCarriageGrip.frame.translation.x, -rightCarriageGrip.frame.translation.x, "carriage grip mirror x");
    near(leftCarriageGrip.frame.translation.x, CART_INPUTS.carriage.lineGripSpacing / 2, "carriage grip spacing");
    near(leftCarriageGrip.frame.translation.y, CART_INPUTS.carriage.lineGripHeight, "carriage grip height");
    near(
      leftCarriageGrip.frame.translation.z,
      carriage.dimensions.wheelbase! + CART_INPUTS.carriage.lineGripAhead,
      "carriage grip ahead of the front axle",
    );
    near(leftCarriageGrip.frame.translation.y, rightCarriageGrip.frame.translation.y, "carriage grip mirror y");
    near(leftCarriageGrip.frame.translation.z, rightCarriageGrip.frame.translation.z, "carriage grip mirror z");
  });

  test("moves single-tree trace sites with the animal's draft and barrel while leaving them unchanged on mass edits and skipping re-reads across sampled spins", (): void => {
    let partReads: number = 0;
    const compileCart = (overrides: Partial<AutoMovieArchetypeHorseCart.IParams>) => {
      const declaration = AutoMovieArchetypeHorseCart.create(
        {
          ...CART_INPUTS.cart,
          model: "dennettGig",
          measurements: CART_SPECIMENS,
          ...overrides,
        },
        7,
      );
      const rawParts = declaration.parts;
      Object.defineProperty(declaration, "parts", {
        enumerable: true,
        configurable: true,
        get() {
          partReads += 1;
          return rawParts;
        },
      });
      return requireArchetypeFixture(compiler.model.compile(declaration));
    };

    const baselinePub = compileCart({});
    const readsAfterBaseline: number = partReads;
    assert.ok(readsAfterBaseline > 0, "compilation reads declared parts");

    const reader = requireArchetypeFixture(
      compiler.model.prepare(baselinePub, {
        tables: ["site"],
        sites: ["leftTrace", "rightTrace", "leftLineGrip", "rightLineGrip"],
      }),
    );
    const identity = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const rest = requireArchetypeFixture(
      reader.read({ type: "site", id: "leftTrace", state: {}, placement: identity }),
    ).frame;
    for (const angle of [45, -30, 90, 0, -30, 45]) {
      const sampled = requireArchetypeFixture(
        reader.read({
          type: "site",
          id: "leftTrace",
          state: { leftSpin: [angle], rightSpin: [angle] },
          placement: identity,
        }),
      ).frame;
      assert.deepEqual(sampled, rest);
    }
    assert.equal(
      partReads,
      readsAfterBaseline,
      "repeated and shuffled site reads trigger zero re-compilation",
    );

    const baseline = baselinePub.model;
    const heavier = compileCart({ mass: CART_INPUTS.cart.mass + 25 }).model;
    const raised = compileCart({
      animal: cartAnimal({ leftDraft: { y: animalAt("leftDraft").y + 0.08 } }),
    }).model;
    const wider = compileCart({
      animal: cartAnimal({ leftTug: { x: animalAt("leftTug").x + 0.025 } }),
    }).model;
    assert.ok(partReads > readsAfterBaseline, "changed inputs trigger fresh compilation");

    assert.deepEqual(
      siteOf(heavier, "leftTrace").frame,
      siteOf(baseline, "leftTrace").frame,
    );
    near(
      siteOf(raised, "leftTrace").frame.translation.y -
        siteOf(baseline, "leftTrace").frame.translation.y,
      0.08,
      "a higher draft raises leftTrace",
    );
    near(
      siteOf(wider, "leftTrace").frame.translation.x -
        siteOf(baseline, "leftTrace").frame.translation.x,
      0.025,
      "a wider barrel widens single-tree leftTrace",
    );
  });
});
