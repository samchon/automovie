import { AutoMovieArchetypeBlade } from "../../../../primitives/shapes/AutoMovieArchetypeBlade";
import { AutoMovieArchetypeBlock } from "../../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeCase } from "../../../../primitives/shapes/AutoMovieArchetypeCase";
import { AutoMovieArchetypeFinish } from "../../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeHoop } from "../../../../primitives/shapes/AutoMovieArchetypeHoop";
import { AutoMovieArchetypeOutline } from "../../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../../primitives/shapes/AutoMovieArchetypePlate";
import { AutoMovieArchetypeTaper } from "../../../../primitives/shapes/AutoMovieArchetypeTaper";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import assert from "node:assert/strict";
import { expectProduct } from "./expectProduct";

const matter = { material: "wood", weight: { type: "density", kgPerM3: 1 } } as const;
const center = { x: 0, y: 0 };
const radius = { operator: "*", left: 0.5, right: 0.02 };
const bottom = [{ y: 0, width: 0.2, depth: 0.1 }, { y: 0.02, width: 0.2, depth: 0.1 }] as const;
const cylinder = [{ y: 0, radius: 0.04 }, { y: 0.1, radius: 0.04 }] as const;

export const SHAPE_OPERATIONS = [
  ["AC12:Finish.cut", "Finish", "cut", "unit=wall", () => {
    const drawing = AutoMovieArchetypeFinish.cut({ unit: "wall", stations: [[0, 0.1], [0.2, 0], [0.8, 0], [1, 0.1]] });
    assert.equal(drawing.type, "finish");
    assert.deepEqual(drawing.bodies.map(({ form }) => form.type), ["edge"]);
  }],
  ["AC12:Finish.eased", "Finish", "eased", "default", () => {
    const drawing = AutoMovieArchetypeFinish.eased({ edge: 0.03 });
    assert.equal(drawing.type, "finish");
    assert.deepEqual(drawing.bodies.map(({ form }) => form.type), ["block"]);
  }],
  ["AC12:Finish.edged", "Finish", "edged", "unit=shortest", () => {
    const drawing = AutoMovieArchetypeFinish.edged({ along: "y", unit: "shortest", corner: 0.1, stations: [[0, 0.1], [0.5, 0], [1, 0.1]] });
    assert.equal(drawing.type, "finish");
    assert.deepEqual(drawing.bodies.map(({ form }) => form.type), ["drawn"]);
  }],
  ["AC12:Finish.plate", "Finish", "plate", "default", () => {
    const drawing = AutoMovieArchetypeFinish.plate({ axis: "y", outline: [[-1, -1], [1, -1], [1, 1], [-1, 1]], stations: [[0, 0.9], [0.5, 1], [1, 0.9]] });
    assert.equal(drawing.type, "finish");
    assert.deepEqual(drawing.bodies.map(({ form }) => form.type), ["drawn"]);
  }],
  ["AC12:Finish.ribbed", "Finish", "ribbed", "default", () => {
    const drawing = AutoMovieArchetypeFinish.ribbed({ count: 12, pitch: [[0, 0.85], [0.5, 1]], stations: [[0, 0.85, 1], [1, 0.85, 1]] });
    assert.equal(drawing.type, "finish");
    assert.deepEqual(drawing.bodies.map(({ form }) => form.type), ["drawn"]);
  }],
  ["AC12:Finish.ring", "Finish", "ring", "bore=square", () => {
    const drawing = AutoMovieArchetypeFinish.ring({ bore: "square", section: [[0.75, 0], [1, 0.5], [0.75, 1]] });
    assert.equal(drawing.type, "finish");
    assert.deepEqual(drawing.bodies.map(({ form }) => form.type), ["turned"]);
  }],
  ["AC12:Finish.turned", "Finish", "turned", "default", () => {
    const drawing = AutoMovieArchetypeFinish.turned({ meridian: [[1, 0], [0.5, 1]] });
    assert.equal(drawing.type, "finish");
    assert.deepEqual(drawing.bodies.map(({ form }) => form.type), ["turned"]);
  }],
  ["AC12:Outline.bore", "Outline", "bore", "default", () => {
    assert.deepEqual(AutoMovieArchetypeOutline.bore({ diameter: 0.02 }), [{ center, radii: { x: radius, y: radius }, from: 0, to: 360, touch: "face" }]);
  }],
  ["AC12:Outline.oval", "Outline", "oval", "default", () => {
    assert.deepEqual(AutoMovieArchetypeOutline.oval({ width: 0.02, height: 0.02 }), [{ center, radii: { x: radius, y: radius }, from: 0, to: 360 }]);
  }],
  ["AC12:Outline.polygon", "Outline", "polygon", "default", () => {
    const [arc] = AutoMovieArchetypeOutline.polygon({ sides: 6, across: 0.02 });
    assert.ok(arc && "segments" in arc && "radii" in arc);
    assert.equal(arc.segments, 6);
    assert.deepEqual(arc.radii, { x: radius, y: radius });
  }],
  ["AC12:Outline.rectangle", "Outline", "rectangle", "default", () => {
    const outline = AutoMovieArchetypeOutline.rectangle({ width: 0.4, height: 0.2 });
    assert.equal(outline.length, 4);
    expectProduct(AutoMovieArchetypePlate.part({ matter, outline, thickness: 0.01 }), { kg: 0.0008 });
  }],
  ["AC12:Plate.between", "Plate", "between", "default", () => {
    expectProduct(AutoMovieArchetypePlate.between({ matter, from: [0, 0, 0], to: [0.3, 0, 0.4], width: 0.1, thickness: 0.02 }), { ports: ["from", "to"], kg: 0.001 });
  }],
  ["AC12:Plate.part", "Plate", "part", "by=back", () => {
    expectProduct(AutoMovieArchetypePlate.part({ matter, by: "back", outline: AutoMovieArchetypeOutline.rectangle({ width: 0.4, height: 0.2 }), thickness: 0.01 }), { kg: 0.0008 });
  }],
  ["AC12:Block.part", "Block", "part", "by=back", () => {
    expectProduct(AutoMovieArchetypeBlock.part({ matter, by: "back", width: 0.04, height: 0.5, depth: 0.04 }), { kg: 0.0008 });
  }],
  ["AC12:Case.around", "Case", "around", "by=back", () => {
    expectProduct(AutoMovieArchetypeCase.around({ matter, by: "back", outline: AutoMovieArchetypeOutline.rectangle({ width: 0.1, height: 0.06 }), height: 0.2, wall: 0.01 }), { kg: 0.00056 });
  }],
  ["AC12:Case.open", "Case", "open", "by=back", () => {
    expectProduct(AutoMovieArchetypeCase.open({ matter, by: "back", width: 0.3, depth: 0.3, height: 0.2, wall: 0.01, floor: 0.02 }), { sites: ["mouth", "inside"], ports: ["floor"] });
  }],
  ["AC12:Case.flared", "Case", "flared", "by=bottom", () => {
    expectProduct(AutoMovieArchetypeCase.flared({ matter, by: "bottom", stations: [...bottom, { y: 0.12, width: 0.3, depth: 0.2 }], wall: 0.01 }), { kg: 0.00116, ports: ["rim"] });
  }],
  ["AC12:Case.oval", "Case", "oval", "by=bottom", () => {
    expectProduct(AutoMovieArchetypeCase.oval({ matter, by: "bottom", stations: [...bottom, { y: 0.1, width: 0.2, depth: 0.1 }], wall: 0.01 }), { ports: ["bottom", "rim"] });
  }],
  ["AC12:Hoop.arc", "Hoop", "arc", "default", () => {
    expectProduct(AutoMovieArchetypeHoop.arc({ matter, radius: 0.1, tube: 0.01, from: 0, to: 90 }), { ports: ["start", "end"] });
  }],
  ["AC12:Hoop.whole", "Hoop", "whole", "default", () => {
    expectProduct(AutoMovieArchetypeHoop.whole({ matter, radius: 0.1, tube: 0.01, grips: { hold: { at: 90, length: 0.06 } } }), { sites: ["rim", "hold"] });
  }],
  ["AC12:Turned.ball", "Turned", "ball", "by=bottom", () => {
    expectProduct(AutoMovieArchetypeTurned.ball({ matter, by: "bottom", radius: 0.036 }), { ports: ["bottom", "top"] });
  }],
  ["AC12:Turned.solid", "Turned", "solid", "by=bottom", () => {
    expectProduct(AutoMovieArchetypeTurned.solid({ matter, by: "bottom", stations: cylinder }), { ports: ["bottom", "top"] });
  }],
  ["AC12:Turned.vessel", "Turned", "vessel", "by=bottom", () => {
    expectProduct(AutoMovieArchetypeTurned.vessel({ matter, by: "bottom", stations: cylinder, wall: 0.003, floor: 0.005 }), { sites: ["rest", "mouth"], ports: ["rim"] });
  }],
  ["AC12:Taper.oval", "Taper", "oval", "by=bottom", () => {
    expectProduct(AutoMovieArchetypeTaper.oval({ matter, by: "bottom", stations: [{ y: 0, width: 0.1, depth: 0.1 }, { y: 0.3, width: 0.05, depth: 0.05 }] }), { ports: ["bottom", "top"] });
  }],
  ["AC12:Taper.square", "Taper", "square", "by=bottom", () => {
    expectProduct(AutoMovieArchetypeTaper.square({ matter, by: "bottom", stations: [{ y: 0, width: 0.1, depth: 0.1 }, { y: 0.3, width: 0.05, depth: 0.05 }] }), { ports: ["bottom", "top"] });
  }],
  ["AC12:Blade.single", "Blade", "single", "default", () => {
    expectProduct(AutoMovieArchetypeBlade.single({ matter, stations: [{ y: 0, edge: 0.03, spine: -0.01, thickness: 0.004 }, { y: 0.2, edge: 0.03, spine: -0.01, thickness: 0.004 }] }), { sites: ["edge", "tip"] });
  }],
  ["AC12:Blade.double", "Blade", "double", "default", () => {
    expectProduct(AutoMovieArchetypeBlade.double({ matter, stations: [{ y: 0, edge: 0.03, back: -0.01, thickness: 0.004 }, { y: 0.2, edge: 0.03, back: -0.01, thickness: 0.004 }] }), { sites: ["edge", "falseEdge"] });
  }],
] as const;
