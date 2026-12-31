import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelBend,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieModelShapeLoft,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelDraw } from "../model-draw/IModelDraw";
import { exposedFaces } from "../model-form/exposedFaces";
import { extrudedForms } from "../model-form/extrudedForms";
import { linearForms } from "../model-form/linearForms";
import { loftForms } from "../model-form/loftForms";
import { modelForms } from "../model-form/modelForms";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IBentPart } from "./IBentPart";
import type { IModelInput } from "./IModelInput";
import { ModelIssues } from "./ModelIssues";
import { bendModel } from "./bendModel";
import { bindModel } from "./bindModel";
import { modelReader } from "./modelReader";
import { placeModel } from "./placeModel";
import { posedMesh } from "./posedMesh";

/** A level bar of 2 m along X that bends about Z. */
const BAR = { type: "path", radius: 0.01, points: [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }] } as const;
const SPEC: IAutoMovieModelBend = {
  id: "bow", part: "bar", length: 2, about: { x: 0, y: 0, z: 1 }, turn: 90, longest: 0.5, halvings: 2,
};
const bend = (some: Partial<IAutoMovieModelBend>): IBentPart =>
  bendModel({ ...SPEC, ...some }, BAR, linearForms(BAR));

describe("bendModel", (): void => {
  test("a nearly straight pinned bar retains the leading curvature at every hinge", () => {
    for (const count of [8, 16]) {
      const shortest = 1 - 1e-6;
      const span = 1 - shortest;
      const { hinges } = bendModel({
        id: "pin", part: "bar", length: 2, shortest,
        about: SPEC.about, longest: 2 / count, halvings: 4,
      }, BAR, linearForms(BAR));
      assert.equal(hinges.length, count - 1);
      // m = span + O(span^2), K(m) = pi/2 + O(span).
      const leading = 360 * Math.sqrt(span) / count;
      for (const hinge of hinges)
        assert.ok(Math.abs(hinge.travel - leading) <= leading * span,
          JSON.stringify({ leading, travel: hinge.travel }));
    }
  });

  test("an even bend gives equal hinges that add up to the whole turn", (): void => {
    const { hinges, owners, forms } = bend({});
    assert.equal(forms.length, 4);
    assert.deepEqual(hinges.map(({ id, parent }) => [id, parent]), [["bow3", null], ["bow2", "bow3"], ["bow1", "bow2"]]);
    assert.deepEqual(owners, ["bow1", "bow2", "bow3", null]);
    for (const { travel } of hinges) assert.ok(Math.abs(travel - 30) < 1e-9);
    for (const { frame } of hinges)
      assert.ok(rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }).z > 1 - 1e-9);

    // Non-dyadic bar lengths keep identical per-link bend weights without 1-ULP subtraction drift.
    for (const len of [0.6, 0.45] as const) {
      const nonDyadicBar = {
        type: "path",
        radius: 0.004,
        points: [{ x: 0, y: 0, z: 0 }, { x: len, y: 0, z: 0 }],
      } as const;
      const stemBent: IBentPart = bendModel(
        { id: "stemBend", part: "stem", length: len, about: { x: 0, y: 0, z: 1 }, turn: 90, longest: len / 4, halvings: 2 },
        nonDyadicBar,
        linearForms(nonDyadicBar),
      );
      const travels: readonly number[] = stemBent.hinges.map(({ travel }) => travel);
      assert.equal(travels.length, 3);
      assert.equal(travels[0], travels[1]);
      assert.equal(travels[1], travels[2]);
      assert.ok(Math.abs(travels[0]! - 30) < 1e-12);
    }
  });

  test("what is held in its middle bends both of its ends to one side", (): void => {
    const { hinges, owners } = bend({ held: 0.6, by: { coordinate: { of: "draw" }, full: 2 } });
    assert.deepEqual(owners, ["bow1", "bow2", null, "bow3"]);
    const turns = new Map(hinges.map(({ id, rows }) => [id, rows.at(-1)!.follower]));
    assert.ok(turns.get("bow1")! > 0 && turns.get("bow3")! < 0);
    assert.deepEqual(hinges[0]!.rows.map(({ leader }) => leader), [-2, 2]);
  });

  test("shares a driven hinge at the grip between the two branches", (): void => {
    const by = { coordinate: { of: "draw" }, full: 2 };
    const { hinges, owners } = bend({ held: 0.5, by });
    assert.deepEqual(owners, ["bow1", "bow2", "bow0", "bow3"]);
    const turns = new Map(hinges.map(({ id, parent, frame, rows }) =>
      [id, [parent, frame.translation.x, rows.at(-1)!.follower]]));
    assert.deepEqual(turns, new Map<string, (string | number | null)[]>([
      ["bow1", ["bow2", 0.5, 30]],
      ["bow2", [null, 1, 15]],
      ["bow0", [null, 1, -15]],
      ["bow3", ["bow0", 1.5, -30]],
    ]));
    // With two one-metre arms a 60 degree turn moves each tip by one metre.
    const sag = bend({ held: 0.5, by, turn: undefined, sag: 1, longest: 1 });
    assert.equal(sag.hinges.length, 2);
    for (const hinge of sag.hinges) assert.ok(Math.abs(hinge.travel - 60) < 1e-9);
    assert.equal(bend({ held: 0.5 }).hinges.length, 3);
  });

  test("a bar on two posts turns at its first end by half of its bend", (): void => {
    const { hinges } = bend({ held: "both", by: { coordinate: { of: "load" }, full: 1 } });
    const [first, ...others] = hinges;
    assert.deepEqual([first!.id, first!.parent], ["bow0", null]);
    // Four equal links with three hinges of 30 degrees have their chord at 45 degrees.
    assert.ok(Math.abs(first!.rows.at(-1)!.follower - 45) < 1e-9);
    assert.ok(others.every(({ rows }) => Math.abs(rows.at(-1)!.follower + 30) < 1e-9));
  });

  test("the form of the bend sets how the hinges share it", (): void => {
    const { hinges } = bend({ form: [{ at: 0, bend: 0 }, { at: 1, bend: 5 }] });
    assert.deepEqual(hinges.map(({ travel }) => Math.round(travel)), [45, 30, 15]);
  });

  test("a sag in metres is what the middle of a bar on two posts goes down", (): void => {
    const { hinges } = bend({
      turn: undefined, sag: 0.1, longest: 1, held: "both", by: { coordinate: { of: "load" }, full: 1 },
    });
    // Two links of 1 m make an even triangle, so each stands at the angle whose sine is the sag.
    const degrees: number = Math.asin(0.1) * (180 / Math.PI);
    const firstDeg: number = hinges[0]!.rows.at(-1)!.follower;
    const midDeg: number = hinges[1]!.rows.at(-1)!.follower;
    assert.ok(Math.abs(firstDeg - degrees) <= 0.5, `first ${firstDeg} vs ${degrees}`);
    assert.ok(Math.abs(midDeg + 2 * degrees) <= 0.5, `mid ${midDeg} vs ${-2 * degrees}`);
    assert.ok(Math.abs(Math.sin((firstDeg * Math.PI) / 180) - 0.1) <= 0.005 * 0.1);
  });

  test("what lies before the bending length goes with its first link", (): void => {
    const { spans, hinges } = bend({ start: 0.5, length: undefined, halvings: 0 });
    assert.deepEqual([spans.length, hinges.length], [1, 0]);
    const cut: IBentPart = bend({ start: 0.5, length: 1, halvings: 1 });
    assert.deepEqual(cut.spans.map(({ from, to }) => [from.x, to.x]), [[0, 1], [1, 2]]);
    assert.equal(cut.hinges[0]!.frame.translation.x, 1);
  });

  test("a bend about its own course or with two measures is refused", (): void => {
    for (const wrong of [{ about: { x: 1, y: 0, z: 0 } }, { shortest: 0.5 }, { length: 3 }, { held: "both" }] as const)
      assert.throws(() => bend(wrong), RangeError);
  });

  test("bends a hollow walled extrusion as watertight parallel rings with zero heel gap", (): void => {
    const collarShape: IAutoMovieModelShapeExtrusion = {
      type: "extrusion",
      outer: [
        { center: { x: 0, y: -0.0775 }, radii: { x: 0.0375, y: 0.0375 }, from: 180, to: 360 },
        { center: { x: 0, y: -0.0425 }, radii: { x: 0.0375, y: 0.0375 }, from: 0, to: 180 },
      ],
      wall: { thickness: 0.005 },
      depth: 0.15,
    };
    const cells = extrudedForms(collarShape);
    assert.ok(cells.length > 4, `expected parallel wall cells, got ${cells.length}`);

    const bent: IBentPart = bendModel(
      {
        id: "ankle",
        part: "ankle-shell",
        about: { x: 1, y: 0, z: 0 },
        turn: 20,
        longest: 0.02,
        halvings: 3,
        held: "last",
        by: { coordinate: { of: "flex" }, full: 20 },
      },
      collarShape,
      cells,
    );
    const slices: number = 8;
    const perSlice: number = cells.length;
    assert.equal(bent.forms.length, slices * perSlice);
    assert.equal(bent.spans.length, slices * perSlice);
    assert.equal(bent.owners.length, slices * perSlice);
    assert.equal(bent.hinges.length, slices - 1);

    // Every cell in a slice shares one hinge owner, and the held bottom slice has owner null.
    for (let s: number = 0; s < slices; ++s) {
      const expectedOwner: string | null = s === slices - 1 ? null : `ankle${s + 1}`;
      for (let c: number = 0; c < perSlice; ++c) {
        const idx: number = s * perSlice + c;
        assert.equal(bent.spans[idx]!.link, s);
        assert.equal(bent.owners[idx], expectedOwner);
      }
    }

    // Exact volume preservation across slicing.
    const originalVolume: number = cells.reduce((sum, cell) => sum + cell.volume, 0);
    const slicedVolume: number = bent.forms.reduce((sum, form) => sum + form.volume, 0);
    assert.ok(Math.abs(slicedVolume - originalVolume) < 1e-12);

    // Watertightness: every slice is a closed genus-1 ring (chi = 0) and adjacent slices meet flush.
    for (let s: number = 0; s < slices; ++s) {
      const sliceForms = bent.forms.slice(s * perSlice, (s + 1) * perSlice);
      const warnings: string[] = [];
      const exposed = exposedFaces(sliceForms, undefined, (reason) => warnings.push(reason));
      assert.deepEqual(warnings, []);
      const vertices = new Set<string>();
      const undirected = new Set<string>();
      const directed = new Map<string, number>();
      for (const face of exposed) {
        const n: number = face.loop.length;
        for (let i: number = 0; i < n; ++i) {
          const a: IAutoMovieVector3 = face.loop[i]!;
          const b: IAutoMovieVector3 = face.loop[(i + 1) % n]!;
          const ka: string = `${a.x.toFixed(9)},${a.y.toFixed(9)},${a.z.toFixed(9)}`;
          const kb: string = `${b.x.toFixed(9)},${b.y.toFixed(9)},${b.z.toFixed(9)}`;
          vertices.add(ka);
          const dir: string = `${ka}->${kb}`;
          directed.set(dir, (directed.get(dir) ?? 0) + 1);
          undirected.add(ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`);
        }
      }
      for (const [dir, count] of directed) {
        assert.equal(count, 1, `slice ${s} duplicate boundary half-edge ${dir}`);
        const [ka, kb] = dir.split("->");
        assert.equal(directed.get(`${kb}->${ka}`), 1, `slice ${s} open boundary edge ${dir}`);
      }
      assert.equal(vertices.size - undirected.size + exposed.length, 0);
    }
    for (let s: number = 0; s < slices - 1; ++s) {
      for (let c: number = 0; c < perSlice; ++c) {
        const topEnd = bent.forms[s * perSlice + c]!.sections![1]!.points;
        const nextStart = bent.forms[(s + 1) * perSlice + c]!.sections![0]!.points;
        assert.equal(topEnd.length, nextStart.length);
        for (let p: number = 0; p < topEnd.length; ++p) {
          assert.ok(Math.abs(topEnd[p]!.x - nextStart[p]!.x) < 1e-12);
          assert.ok(Math.abs(topEnd[p]!.y - nextStart[p]!.y) < 1e-12);
          assert.ok(Math.abs(topEnd[p]!.z - nextStart[p]!.z) < 1e-12);
        }
      }
    }

    // Continuous bend: hinges lie on the cross-section centroid, aligned with +X, summing to 20 deg.
    const expectedCentroidY: number =
      cells.reduce((sum, cell) => sum + cell.centroid.y * cell.volume, 0) / originalVolume;
    const totalTravel: number = bent.hinges.reduce((sum, h) => sum + h.travel, 0);
    assert.ok(Math.abs(totalTravel - 20) < 1e-12);
    for (const h of bent.hinges) {
      assert.ok(Math.abs(h.frame.translation.x) < 1e-12);
      assert.ok(Math.abs(h.frame.translation.y - expectedCentroidY) < 1e-12);
      assert.ok(rotateVector(h.frame.rotation, { x: 0, y: 1, z: 0 }).x > 1 - 1e-9);
    }

    // Full compiled pose: ankle-shell stands on quarter (turn x: 90), flexes forward with zero heel gap.
    const quarterShape: IAutoMovieModelShapeExtrusion = {
      type: "extrusion",
      outer: collarShape.outer,
      wall: { thickness: 0.005 },
      depth: 0.06,
    };
    const skateModel: IModelInput = {
      id: "skate-collar",
      family: "test",
      name: "skate-collar",
      stands: false,
      dimensions: {},
      provenance: { models: {}, bands: {}, figures: {}, units: {} },
      parts: [
        { id: "quarter", shape: quarterShape },
        { id: "ankle-shell", shape: collarShape },
      ],
      connections: [
        { parent: { part: null, turn: { x: 90 } }, child: { part: "quarter", align: { z: "max" } } },
        { parent: { part: "quarter", align: { z: "min" } }, child: { part: "ankle-shell", align: { z: "max" } } },
      ],
      bends: [
        {
          id: "ankle",
          part: "ankle-shell",
          about: { x: 1, y: 0, z: 0 },
          turn: 20,
          longest: 0.02,
          halvings: 3,
          held: "last",
          by: { coordinate: { of: "flex" }, full: 20 },
        },
      ],
      rig: {
        channels: [{ id: "flex", unit: "deg", range: { least: 0, most: 20 }, rest: 0 }],
      },
      sites: [],
      joints: [],
      materials: [],
      images: [],
      fragments: [],
      lines: [],
      physics: { mass: 0.9, material: "composite" },
    };
    const record = assembleTestModel(skateModel);
    const reader = modelReader(record, { tables: ["pose"], sites: [] });
    const restPose = reader.read({ type: "pose", state: { flex: [0] } });
    const flexedPose = reader.read({ type: "pose", state: { flex: [20] } });
    assert.ok(restPose.success && flexedPose.success);

    const shellParts = (parts: typeof restPose.value.parts) =>
      parts.filter((part) => part.name === "ankle-shell");
    const restShell = shellParts(restPose.value.parts);
    const flexedShell = shellParts(flexedPose.value.parts);
    assert.equal(restShell.length, slices * perSlice);

    // Bottom held slice (last slice) must remain completely stationary: zero heel gap!
    const quarterTopY: number = 0.06;
    for (let c: number = 0; c < perSlice; ++c) {
      const idx: number = (slices - 1) * perSlice + c;
      const restPart = restShell[idx]!;
      const flexedPart = flexedShell[idx]!;
      assert.deepEqual(flexedPart.transform, restPart.transform);
      assert.ok(flexedPart.geometry.type === "mesh");
      const mesh = posedMesh(flexedPart, flexedPart.geometry.mesh);
      let minY: number = Infinity;
      for (let k: number = 1; k < mesh.positions.length; k += 3)
        minY = Math.min(minY, mesh.positions[k]!);
      assert.ok(Math.abs(minY - quarterTopY) < 1e-12, `heel/base lifted: ${minY} vs ${quarterTopY}`);
    }

    // Upper slices lean continuously forward (+Z in model space) with monotonically increasing Z shift.
    const sliceMeanZ = (parts: typeof flexedShell, s: number): number => {
      let sumZ: number = 0;
      let count: number = 0;
      for (let c: number = 0; c < perSlice; ++c) {
        const part = parts[s * perSlice + c]!;
        assert.ok(part.geometry.type === "mesh");
        const mesh = posedMesh(part, part.geometry.mesh);
        for (let k: number = 2; k < mesh.positions.length; k += 3) {
          sumZ += mesh.positions[k]!;
          ++count;
        }
      }
      return sumZ / count;
    };
    let prevShift: number = -1;
    for (let s: number = slices - 1; s >= 0; --s) {
      const shift: number = sliceMeanZ(flexedShell, s) - sliceMeanZ(restShell, s);
      if (s === slices - 1) assert.ok(Math.abs(shift) < 1e-12);
      else assert.ok(shift > prevShift + 1e-4, `slice ${s} shift ${shift} did not exceed ${prevShift}`);
      prevShift = shift;
    }
    assert.ok(prevShift > 0.02, `expected clear forward lean at top rim, got ${prevShift}`);
  });

  test("bends open-wall C-channel and holed extrusions with start/length and non-default held ends", (): void => {
    const channel: IAutoMovieModelShapeExtrusion = {
      type: "extrusion",
      outer: [{ x: 0.05, y: 0.04 }, { x: -0.05, y: 0.04 }, { x: -0.05, y: -0.04 }, { x: 0.05, y: -0.04 }],
      wall: { thickness: 0.006, open: true },
      depth: 0.4,
    };
    const channelCells = extrudedForms(channel);
    assert.ok(channelCells.length > 1);
    const channelBent = bendModel(
      {
        id: "ch",
        part: "channel",
        start: 0.1,
        length: 0.2,
        about: { x: 0, y: 1, z: 0 },
        turn: 30,
        longest: 0.05,
        halvings: 2,
        held: "first",
      },
      channel,
      channelCells,
    );
    assert.equal(channelBent.hinges.length, 3);
    assert.equal(channelBent.forms.length, 4 * channelCells.length);
    const origVol = channelCells.reduce((s, c) => s + c.volume, 0);
    const bentVol = channelBent.forms.reduce((s, f) => s + f.volume, 0);
    assert.ok(Math.abs(bentVol - origVol) < 1e-12);
    // Held first slice has owner null across all parallel cells.
    for (let c: number = 0; c < channelCells.length; ++c)
      assert.equal(channelBent.owners[c], null);

    const holed: IAutoMovieModelShapeExtrusion = {
      type: "extrusion",
      outer: [{ x: -0.06, y: -0.04 }, { x: 0.06, y: -0.04 }, { x: 0.06, y: 0.04 }, { x: -0.06, y: 0.04 }],
      holes: [[{ x: -0.03, y: -0.02 }, { x: 0.03, y: -0.02 }, { x: 0.03, y: 0.02 }, { x: -0.03, y: 0.02 }]],
      depth: 0.2,
    };
    const holedCells = extrudedForms(holed);
    assert.ok(holedCells.length > 1);
    const holedBent = bendModel(
      {
        id: "tube",
        part: "tube",
        about: { x: 1, y: 0, z: 0 },
        sag: 0.02,
        longest: 0.05,
        halvings: 2,
        held: 0.5,
      },
      holed,
      holedCells,
    );
    assert.equal(holedBent.hinges.length, 3);
    assert.ok(Math.abs(
      holedBent.forms.reduce((s, f) => s + f.volume, 0) -
      holedCells.reduce((s, c) => s + c.volume, 0),
    ) < 1e-12);
  });

  test("wrap bend coils a strap round circular, multi-round spiral, and oval contours", (): void => {
    // 1. Circle of diameter D = 1 / pi has perimeter = 1 m (half of 2 m bar = 1 round, full 2 m bar = 2 rounds).
    const diameter: number = 1 / Math.PI;
    const oneRound: IBentPart = bend({
      turn: undefined,
      length: 1,
      wrap: { along: diameter, across: diameter },
      longest: 0.1,
      halvings: 4,
    });
    const oneRoundTurn: number = oneRound.hinges.reduce((sum, h) => sum + h.travel, 0);
    assert.ok(Math.abs(oneRoundTurn - 360) < 1e-4, `expected 360 deg, got ${oneRoundTurn}`);
    const firstTravel: number = oneRound.hinges[0]!.travel;
    for (const h of oneRound.hinges)
      assert.ok(Math.abs(h.travel - firstTravel) < 1e-4);

    // Half round gives 180 deg.
    const halfRound: IBentPart = bend({
      turn: undefined,
      length: 0.5,
      wrap: { along: diameter, across: diameter },
      longest: 0.1,
      halvings: 3,
    });
    assert.ok(Math.abs(halfRound.hinges.reduce((sum, h) => sum + h.travel, 0) - 180) < 1e-4);

    // 2. Multi-round spiral with thickness > 0: Steiner parallel-curve buildup.
    const d: number = 0.3;
    const t: number = 0.01;
    // Exact 2-round arc length: 2 * pi * d + 4 * pi * t = pi * (2 * d + 4 * t).
    const twoRoundLen: number = Math.PI * (2 * d + 4 * t);
    const spiralBar = {
      type: "path",
      radius: 0.005,
      points: [{ x: 0, y: 0, z: 0 }, { x: twoRoundLen, y: 0, z: 0 }],
    } as const;
    const spiral = bendModel(
      {
        id: "coil",
        part: "bar",
        about: { x: 0, y: 0, z: 1 },
        wrap: { along: d, across: d, thickness: t },
        longest: twoRoundLen / 32,
        halvings: 5,
        held: "last",
      },
      spiralBar,
      linearForms(spiralBar),
    );
    const spiralTurn: number = spiral.hinges.reduce((sum, h) => sum + h.travel, 0);
    assert.ok(Math.abs(spiralTurn - 720) < 1e-3, `expected 720 deg, got ${spiralTurn}`);
    // Hinge closest to held end (round 0, index 0 in hinges list) turns tighter than hinge on round 1 (last in hinges list).
    const innerAngle: number = spiral.hinges[0]!.travel;
    const outerAngle: number = spiral.hinges.at(-1)!.travel;
    const expectedRatio: number = (d + 3 * t) / (d + t);
    assert.ok(
      Math.abs(innerAngle / outerAngle - expectedRatio) < 1e-3,
      `ratio ${innerAngle / outerAngle} vs ${expectedRatio}`,
    );

    // 3. Oval contour: tighter curvature on narrow sides (90 deg) than on broad faces (0 deg).
    const ovalBar = {
      type: "path",
      radius: 0.002,
      points: [{ x: 0, y: 0, z: 0 }, { x: 0.85, y: 0, z: 0 }],
    } as const;
    const ovalLast = bendModel(
      {
        id: "oval",
        part: "bar",
        about: { x: 0, y: 0, z: 1 },
        wrap: { along: 0.32, across: 0.16, thickness: 0.004 },
        longest: 0.85 / 32,
        halvings: 5,
        held: "last",
      },
      ovalBar,
      linearForms(ovalBar),
    );
    const ovalFirst = bendModel(
      {
        id: "oval",
        part: "bar",
        about: { x: 0, y: 0, z: 1 },
        wrap: { along: 0.32, across: 0.16, thickness: 0.004 },
        longest: 0.85 / 32,
        halvings: 5,
        held: "first",
      },
      ovalBar,
      linearForms(ovalBar),
    );
    // Broad face (first hinge from held end) has strictly smaller turn than quarter-turn narrow side.
    const broadHinge: number = ovalLast.hinges[0]!.travel;
    const narrowHinge: number = ovalLast.hinges[Math.floor(ovalLast.hinges.length / 4)]!.travel;
    assert.ok(narrowHinge > 2 * broadHinge, `expected narrow ${narrowHinge} >> broad ${broadHinge}`);
    // held: "first" mirrors held: "last" exactly in hinge travel magnitude.
    assert.equal(ovalFirst.hinges.length, ovalLast.hinges.length);
    for (let i: number = 0; i < ovalLast.hinges.length; ++i)
      assert.ok(Math.abs(ovalFirst.hinges[i]!.travel - ovalLast.hinges[i]!.travel) < 1e-9);

    // 4. held: 0.5 splits both branches around the held link's midpoint (summing to 360 deg).
    const midWrap: IBentPart = bend({
      turn: undefined,
      length: 1,
      wrap: { along: diameter, across: diameter },
      longest: 0.1,
      halvings: 4,
      held: 0.5,
    });
    const firstBranch = midWrap.hinges.filter((h) => h.rows.at(-1)!.follower > 0);
    const lastBranch = midWrap.hinges.filter((h) => h.rows.at(-1)!.follower < 0);
    const sumFirst: number = firstBranch.reduce((s, h) => s + h.travel, 0);
    const sumLast: number = lastBranch.reduce((s, h) => s + h.travel, 0);
    // 17 links ([1/32, 1/16, ..., 1/16, 1/32]) hold link 8 ([15/32, 17/32], midpoint 0.5) -> exact 180 deg each.
    assert.ok(Math.abs(sumFirst - 180) < 1e-6, `first branch ${sumFirst}`);
    assert.ok(Math.abs(sumLast - 180) < 1e-6, `last branch ${sumLast}`);
    assert.ok(Math.abs(sumFirst + sumLast - 360) < 1e-6);

    // 5. Invalid wrap combinations are refused.
    for (const wrong of [
      { wrap: { along: 0.3, across: 0.2 } }, // both turn and wrap
      { turn: undefined, wrap: { along: 0.3, across: 0.2 }, form: [{ at: 0, bend: 1 }] },
      { turn: undefined, wrap: { along: 0.3, across: 0.2 }, held: "both" as const, by: { coordinate: { of: "c" }, full: 1 } },
      { turn: undefined, wrap: { along: 0, across: 0.2 } },
      { turn: undefined, wrap: { along: 0.3, across: -0.1 } },
      { turn: undefined, wrap: { along: 0.3, across: 0.2, thickness: -0.001 } },
    ])
      assert.throws(() => bend(wrong), RangeError);
  });

  test("a declarative wrap bend with bound dimensions closes a tapered strap round an oval", (): void => {
    const breadth: number = 0.3;
    const depth: number = 0.22;
    const thickness: number = 0.004;
    const width: number = 0.035;
    const strapLength: number = 0.98;
    const declaration: IAutoMovieModelDeclaration<
      "tongueTip" | "buckle",
      "breadth" | "depth" | "thickness" | "width" | "strapLength"
    > = {
      type: "model",
      id: "wrapped-strap",
      name: "wrapped-strap",
      draw: {
        family: "test",
        units: {
          breadth: "m",
          depth: "m",
          thickness: "m",
          width: "m",
          strapLength: "m",
        },
        fixed: { breadth, depth, thickness, width, strapLength },
      },
      parts: [
        {
          id: "strap",
          shape: {
            type: "loft",
            outer: [
              [
                { x: { operator: "*", left: -1, right: { dimension: "strapLength" } }, y: 0, z: -0.008 },
                { x: { operator: "*", left: -1, right: { dimension: "strapLength" } }, y: 0, z: 0.008 },
                { x: { operator: "*", left: -1, right: { dimension: "strapLength" } }, y: { dimension: "thickness" }, z: 0.008 },
                { x: { operator: "*", left: -1, right: { dimension: "strapLength" } }, y: { dimension: "thickness" }, z: -0.008 },
              ],
              [
                { x: { operator: "+", left: { operator: "*", left: -1, right: { dimension: "strapLength" } }, right: 0.05 }, y: 0, z: -0.0175 },
                { x: { operator: "+", left: { operator: "*", left: -1, right: { dimension: "strapLength" } }, right: 0.05 }, y: 0, z: 0.0175 },
                { x: { operator: "+", left: { operator: "*", left: -1, right: { dimension: "strapLength" } }, right: 0.05 }, y: { dimension: "thickness" }, z: 0.0175 },
                { x: { operator: "+", left: { operator: "*", left: -1, right: { dimension: "strapLength" } }, right: 0.05 }, y: { dimension: "thickness" }, z: -0.0175 },
              ],
              [
                { x: 0, y: 0, z: -0.0175 },
                { x: 0, y: 0, z: 0.0175 },
                { x: 0, y: { dimension: "thickness" }, z: 0.0175 },
                { x: 0, y: { dimension: "thickness" }, z: -0.0175 },
              ],
            ],
          } satisfies IAutoMovieModelDeclaration.IBind<
            IAutoMovieModelShapeLoft,
            "breadth" | "depth" | "thickness" | "width" | "strapLength"
          >,
        },
      ],
      bends: [
        {
          id: "closing",
          part: "strap",
          about: { x: 0, y: 0, z: 1 },
          wrap: {
            along: { dimension: "breadth" },
            across: { dimension: "depth" },
            thickness: { dimension: "thickness" },
          },
          longest: { operator: "/", left: { dimension: "strapLength" }, right: 32 },
          halvings: 5,
          held: "last",
          by: { coordinate: { of: "closed" }, full: 1 },
        },
      ],
      rig: {
        channels: [{ id: "closed", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      },
      sites: [
        { id: "buckle", at: { part: "strap", align: { x: "max" } } },
        { id: "tongueTip", at: { part: "strap", align: { x: "min" } } },
      ],
      physics: { mass: 0.2, material: "leather" },
    };
    const fields: Record<string, unknown> = { ...declaration };
    const member = {
      id: declaration.id,
      field: (name: string): unknown =>
        Object.hasOwn(fields, name) ? { value: fields[name] } : undefined,
    } as unknown as IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>;
    const draw: IModelDraw = {
      dimensions: { breadth, depth, thickness, width, strapLength },
      provenance: {
        models: {},
        bands: {},
        figures: {},
        units: { breadth: "m", depth: "m", thickness: "m", width: "m", strapLength: "m" },
      },
    };
    const issues: ModelIssues = new ModelIssues();
    const bound: IModelInput = bindModel(
      {} as IAutoMovieCompilerQueryContext,
      member,
      [],
      draw,
      (): never => assert.fail("no other model is read"),
      issues,
    );
    assert.deepEqual(issues.errors, []);
    const record = assembleTestModel(bound);
    const reader = modelReader(record, { tables: ["pose"], sites: ["buckle", "tongueTip"] });
    const open = reader.read({ type: "pose", state: { closed: [0] } });
    const closed = reader.read({ type: "pose", state: { closed: [1] } });
    assert.ok(open.success && closed.success);

    // At rest (closed = 0), strap spans its full length along X.
    const extentOf = (parts: typeof open.value.parts): { x: number; y: number } => {
      let minX: number = Infinity;
      let maxX: number = -Infinity;
      let minY: number = Infinity;
      let maxY: number = -Infinity;
      for (const part of parts) {
        assert.ok(part.geometry.type === "mesh");
        const mesh = posedMesh(part, part.geometry.mesh);
        for (let k: number = 0; k < mesh.positions.length; k += 3) {
          minX = Math.min(minX, mesh.positions[k]!);
          maxX = Math.max(maxX, mesh.positions[k]!);
          minY = Math.min(minY, mesh.positions[k + 1]!);
          maxY = Math.max(maxY, mesh.positions[k + 1]!);
        }
      }
      return { x: maxX - minX, y: maxY - minY };
    };
    const openExtent = extentOf(open.value.parts);
    assert.ok(Math.abs(openExtent.x - strapLength) < 1e-6);

    // At closed = 1, the strap wraps closely round the breadth x depth oval and the tongue runs past the buckle.
    const closedExtent = extentOf(closed.value.parts);
    assert.ok(
      Math.abs(closedExtent.x - breadth) < 0.025,
      `closed X extent ${closedExtent.x} vs breadth ${breadth}`,
    );
    assert.ok(
      Math.abs(closedExtent.y - depth) < 0.025,
      `closed Y extent ${closedExtent.y} vs depth ${depth}`,
    );
    const buckleSite = closed.value.affordances.find((a) => a.id === "buckle")!;
    const tongueSite = closed.value.affordances.find((a) => a.id === "tongueTip")!;
    assert.ok(
      tongueSite.frame.translation.x < buckleSite.frame.translation.x - 0.05,
      `expected tongue (${tongueSite.frame.translation.x}) past buckle (${buckleSite.frame.translation.x})`,
    );

    // Verify direct loftForms also handles unequal-length cells cleanly.
    const loftCells = loftForms(
      bound.parts[0]!.shape as IAutoMovieModelShapeLoft,
      () => {},
    );
    assert.equal(loftCells.length, 2);
    const tipPos = preparePoint({
      position: tongueSite.frame.translation,
      rotation: tongueSite.frame.rotation,
    })({ x: 0, y: 0, z: 0 });
    assert.ok(Number.isFinite(tipPos.x) && Number.isFinite(tipPos.y));
  });

  test("wrap bend rejects unrepresentable tiny-diameter travel cleanly without hanging", (): void => {
    const unitBar = {
      type: "path",
      radius: 0.01,
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
      ],
    } as const;
    const tinyWrap: IAutoMovieModelBend = {
      id: "tiny",
      part: "bar",
      length: 1,
      about: { x: 0, y: 0, z: 1 },
      wrap: { along: 1e-20, across: 1e-20, thickness: 0 },
      longest: 0.25,
      halvings: 2,
    };
    assert.throws(
      () => bendModel(tinyWrap, unitBar, linearForms(unitBar)),
      { name: "RangeError", message: /Unrepresentable hinge travel/ },
    );

    // Non-finite perimeter (overflowing or subnormal) and huge travel also fail cleanly.
    for (const wrap of [
      { along: 1e308, across: 1e308, thickness: 0 },
      { along: 1e-324, across: 1e-324, thickness: 0 },
      { along: 1e-20, across: 1e-20, thickness: 1e-30 },
    ] as const) {
      assert.throws(
        () => bendModel({ ...tinyWrap, wrap }, unitBar, linearForms(unitBar)),
        RangeError,
      );
    }

    // Through model placement, an unrepresentable wrap records a clean model.bend finding.
    const issues: ModelIssues = new ModelIssues();
    const input: IModelInput = {
      id: "tiny-wrap-model",
      name: "tiny-wrap-model",
      family: "test",
      dimensions: {},
      provenance: { models: {}, bands: {}, figures: {}, units: {} },
      parts: [{ id: "bar", shape: unitBar }],
      connections: [],
      joints: [],
      bends: [tinyWrap],
      sites: [],
      lines: [],
      materials: [],
      images: [],
      fragments: [],
      physics: null,
      stands: false,
    };
    const placed = placeModel(
      input,
      (shape, physical, index) =>
        issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      issues,
    );
    // The unbent part forms are retained alongside the exact ordered model.bend error.
    const barPlacement = placed.placed.get("bar");
    assert.ok(barPlacement !== undefined && barPlacement.forms.length > 0 && barPlacement.bend === undefined);
    assert.equal(issues.errors.length, 1);
    assert.equal(issues.errors[0]!.producer, "model.bend");
    assert.match(issues.errors[0]!.reason, /Unrepresentable hinge travel/);
  });

  test("wrap bend on extreme-aspect-ratio ellipses keeps single-revolution turn at 360 deg without spurious 2pi jumps", (): void => {
    const bar = {
      type: "path",
      radius: 0.01,
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
      ],
    } as const;
    for (const wrap of [
      { along: 1, across: 1e-20, thickness: 0 },
      { along: 1e-20, across: 1, thickness: 0 },
    ] as const) {
      const bent: IBentPart = bendModel(
        {
          id: "needle",
          part: "bar",
          length: 2,
          about: { x: 0, y: 0, z: 1 },
          wrap,
          longest: 2 / 16,
          halvings: 4,
          held: "last",
        },
        bar,
        linearForms(bar),
      );
      assert.equal(bent.hinges.length, 16);
      const totalTurn: number = bent.hinges.reduce(
        (sum, h) => sum + h.travel,
        0,
      );
      assert.ok(
        bent.hinges.every((h) => Number.isFinite(h.travel) && h.travel >= 0),
        `expected finite non-negative hinge travels for ${JSON.stringify(wrap)}`,
      );
      assert.ok(
        Math.abs(totalTurn - 360) < 1e-2,
        `expected total turn near 360 deg for ${JSON.stringify(wrap)}, got ${totalTurn}`,
      );
    }
  });

  test("complete circular and oval wraps close posed endpoints and track the requested contour for both held ends", (): void => {
    const poseWrap = (
      length: number,
      wrap: IAutoMovieModelBend.IWrap,
      steps: number,
      halvings: number,
      held: "first" | "last",
    ) => {
      const bar = {
        type: "path",
        radius: 0.001,
        points: [
          { x: 0, y: 0, z: 0 },
          { x: length, y: 0, z: 0 },
        ],
      } as const;
      const input: IModelInput = {
        id: `wrap-${held}-${steps}`,
        name: `wrap-${held}-${steps}`,
        family: "test",
        dimensions: {},
        provenance: { models: {}, bands: {}, figures: {}, units: {} },
        parts: [{ id: "bar", shape: bar }],
        connections: [],
        joints: [],
        bends: [
          {
            id: "loop",
            part: "bar",
            length,
            about: { x: 0, y: 0, z: 1 },
            wrap,
            longest: length / steps,
            halvings,
            held,
            by: { coordinate: { of: "closed" }, full: 1 },
          },
        ],
        rig: {
          channels: [
            { id: "closed", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
          ],
        },
        sites: [
          { id: "start", at: { part: "bar", align: { x: "min" }, offset: { x: 0.001, y: 0, z: 0 } } },
          { id: "end", at: { part: "bar", align: { x: "max" }, offset: { x: -0.001, y: 0, z: 0 } } },
        ],
        lines: [],
        materials: [],
        images: [],
        fragments: [],
        physics: null,
        stands: false,
      };
      const record = assembleTestModel(input);
      const reader = modelReader(record, {
        tables: ["pose"],
        sites: ["start", "end"],
      });
      const closed = reader.read({ type: "pose", state: { closed: [1] } });
      assert.ok(closed.success);
      const start = closed.value.affordances.find((a) => a.id === "start")!.frame.translation;
      const end = closed.value.affordances.find((a) => a.id === "end")!.frame.translation;
      const gap: number = Math.hypot(
        end.x - start.x,
        end.y - start.y,
        end.z - start.z,
      );
      const samplePoints: IAutoMovieVector3[] = [];
      for (const part of closed.value.parts) {
        if (part.geometry.type === "mesh") {
          const mesh = posedMesh(part, part.geometry.mesh);
          let sx: number = 0;
          let sy: number = 0;
          let sz: number = 0;
          const count: number = mesh.positions.length / 3;
          for (let k: number = 0; k < mesh.positions.length; k += 3) {
            sx += mesh.positions[k]!;
            sy += mesh.positions[k + 1]!;
            sz += mesh.positions[k + 2]!;
          }
          samplePoints.push({ x: sx / count, y: sy / count, z: sz / count });
        } else {
          assert.ok(part.transform !== null && part.transform !== undefined);
          samplePoints.push(part.transform.translation);
        }
      }
      const bent: IBentPart = bendModel(
        input.bends![0]!,
        bar,
        linearForms(bar),
      );
      const totalTurn: number = bent.hinges.reduce((sum, h) => sum + h.travel, 0);
      return { gap, start, end, samplePoints, totalTurn, hinges: bent.hinges };
    };

    // 1. Complete 1 m circle (diameter 1/pi, thickness 0) at 16 steps and coarse 4 steps, both held ends.
    const diameter: number = 1 / Math.PI;
    const radius: number = 0.5 * diameter;
    for (const [steps, halvings] of [
      [16, 4],
      [4, 2],
    ] as const) {
      const rIn: number = (0.5 / steps) / Math.tan(Math.PI / steps);
      const maxRadialError: number = 2 * (radius - rIn) + 0.002;
      for (const held of ["first", "last"] as const) {
        const res = poseWrap(
          1,
          { along: diameter, across: diameter, thickness: 0 },
          steps,
          halvings,
          held,
        );
        assert.equal(res.hinges.length, steps);
        assert.ok(
          Math.abs(res.totalTurn - 360) < 1e-9,
          `${held} ${steps}-step total turn ${res.totalTurn}`,
        );
        assert.ok(
          res.gap < 1e-12,
          `${held} ${steps}-step circular wrap left endpoint gap ${res.gap} m`,
        );
        const centerX: number = held === "first" ? 0 : 1;
        const centerY: number = -radius;
        for (let i: number = 0; i < res.samplePoints.length; ++i) {
          const pt: IAutoMovieVector3 = res.samplePoints[i]!;
          const radial: number = Math.hypot(pt.x - centerX, pt.y - centerY);
          assert.ok(
            Math.abs(radial - radius) < maxRadialError,
            `${held} ${steps}-step link ${i} radial ${radial} vs ${radius} (limit ${maxRadialError})`,
          );
          if (i > 0 && i < res.samplePoints.length - 1) {
            const polyRadial: number = Math.hypot(pt.x - centerX, pt.y + rIn);
            assert.ok(
              Math.abs(polyRadial - rIn) < 1e-4,
              `${held} ${steps}-step interior link ${i} polygon radial ${polyRadial} vs ${rIn}`,
            );
          }
        }
      }
    }

    // 2. Complete 0.32 x 0.16 oval (thickness 0) at 32 steps, both held ends.
    const along: number = 0.32;
    const across: number = 0.16;
    const semiA: number = 0.5 * along;
    const semiB: number = 0.5 * across;
    const ovalPerimeter: number = (() => {
      const n: number = 360;
      const dPhi: number = (2 * Math.PI) / n;
      let sum: number = 0;
      for (let i: number = 0; i < n; ++i) {
        const p0: number = i * dPhi;
        const pm: number = (i + 0.5) * dPhi;
        const p1: number = (i + 1) * dPhi;
        const s = (p: number): number =>
          Math.hypot(semiA * Math.cos(p), semiB * Math.sin(p));
        sum += (dPhi / 6) * (s(p0) + 4 * s(pm) + s(p1));
      }
      return sum;
    })();
    for (const held of ["first", "last"] as const) {
      const res = poseWrap(
        ovalPerimeter,
        { along, across, thickness: 0 },
        32,
        5,
        held,
      );
      assert.equal(res.hinges.length, 32);
      assert.ok(
        Math.abs(res.totalTurn - 360) < 1e-6,
        `${held} oval total turn ${res.totalTurn}`,
      );
      assert.ok(
        res.gap < 1e-6,
        `${held} oval wrap left endpoint gap ${res.gap} m`,
      );
      const centerX: number = held === "first" ? 0 : ovalPerimeter;
      const centerY: number = -semiB;
      for (const pt of res.samplePoints) {
        const u: number = (pt.x - centerX) / semiA;
        const v: number = (pt.y - centerY) / semiB;
        const normErr: number = Math.abs(Math.hypot(u, v) - 1);
        assert.ok(
          normErr < 0.02,
          `${held} oval link centroid normalized error ${normErr}`,
        );
      }
    }
  });
});
