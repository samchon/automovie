import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../executable/cases/internal/EQUID_INPUTS";
import { AutoMovieArchetypeEquid as Equid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { measureArchetypeJoin } from "../test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const { horse, equipment: { saddle } } = EQUID_INPUTS;
for (const detail of ["low", "high"] as const)
  test.each([saddle.reins.width, 0.004, 0.0008])(`the ${detail} reins pass outside the neck between the grip and bit at %s m`, (width) => {
    const failures: string[] = [];
    let readings = 0;
    for (const [radius, fittings, length] of [
      [0.08, {}, undefined],
      [0.09, { ring: 0.055, rise: 0.2, apart: 0.11, short: 0.13 }, undefined],
      [0.07, { ring: 0.045, rise: 0.13, apart: 0.06, short: 0.07 }, 1.06],
      [0.08, {}, 1.2],
    ] as const) {
      const reins = { ...saddle.reins, width, length };
      const body = { ...horse.body, neck: { ...horse.body.neck, radius } };
      const tack = { ...saddle, reins, fittings: { reins: fittings } };
      const eq = prepareArchetype(Equid.equid("equid", { ...horse, body, tack, detail }, 17), {
        tables: ["pose", "span", "mesh"],
      });
      const measure = measureArchetypeJoin(eq.publication);
      for (const angle of [-30, 0, 15]) {
        const state = { head: [angle, 0, 0] };
        const [placed, left, right, leftMesh, rightMesh] = eq.reader.batch([
          { type: "pose", state },
          { type: "span", line: "rein-left", state },
          { type: "span", line: "rein-right", state },
          { type: "mesh", part: "rein-left", state },
          { type: "mesh", part: "rein-right", state },
        ]);
        const pose = requireArchetypeFixture(placed);
        const neck = pose.parts.find(({ id }) => id === "neck")!.transform;
        assert.ok(neck);
        const site = (name: string) => pose.affordances.find(({ id }) => id === name)!.frame.translation;
        for (const side of ["left", "right"] as const) {
          const line = `rein-${side}`;
          const { span } = requireArchetypeFixture(side === "left" ? left : right);
          const { mesh } = requireArchetypeFixture(side === "left" ? leftMesh : rightMesh);
          const grip = site(`${side}Rein`);
          const bit = site(`${side}Bit`);
          const label = `${side} at ${angle}, radius ${radius}, length ${length}`;
          for (const axis of ["x", "y", "z"] as const)
            assert.ok(Math.abs(span.to[axis] - bit[axis]) < 1e-10, label);
          const x = span.from.x - grip.x;
          const y = span.from.y - grip.y;
          const z = span.from.z - grip.z;
          assert.ok(Math.abs(Math.sqrt(x * x + y * y + z * z) - reins.grip / 2) < 1e-10, label);
          assert.equal(span.slack, length !== undefined && span.length < length, label);
          const join = measure(pose, "neck", line);
          const clearance = radialDistance(mesh, neck) - radius * horse.withersHeight;
          if (join.relation !== "apart" || !(clearance >= 0))
            failures.push(`${label}, slack ${span.slack}: ${join.relation}, clearance ${clearance} m`);
          ++readings;
        }
      }
    }
    assert.equal(readings, 24);
    assert.deepEqual(failures, []);
  });

for (const detail of ["low", "high"] as const)
  test.each([undefined, 1.2])(`the ${detail} reins keep their ends and report unavailable guide clearance with length %s`, (length) => {
    const { rotateVector } = AutoMovieGeometryQuaternion;
    const neckRadius = 0.08 * horse.withersHeight;
    const body = { ...horse.body, neck: { ...horse.body.neck, radius: 0.08 } };
    const guideRadius = neckRadius + saddle.reins.width / 2;
    const equip = (apart: number) => {
      const tack = { ...saddle, reins: { ...saddle.reins, length }, fittings: { reins: { apart } } };
      return prepareArchetype(Equid.equid("equid", { ...horse, body, tack, detail }, 17), {
        tables: ["pose", "mesh", "span"],
      });
    };
    const local = ({ translation, rotation: q }: IAutoMovieTransform, p: IAutoMovieVector3) =>
      rotateVector({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, {
        x: p.x - translation.x, y: p.y - translation.y, z: p.z - translation.z,
      });
    const read = (model: ReturnType<typeof equip>, angle: number) => {
      const state = { neck: [angle, 0, 0] };
      const [placed, a, b, ma, mb] = model.reader.batch([
        { type: "pose", state },
        { type: "span", line: "rein-left", state },
        { type: "span", line: "rein-right", state },
        { type: "mesh", part: "rein-left", state },
        { type: "mesh", part: "rein-right", state },
      ]);
      const pose = placed.value;
      assert.ok(pose);
      const part = (id: string) => pose.parts.find((p) => p.id === id)!.transform!;
      const site = (id: string) => pose.affordances.find((p) => p.id === id)!.frame;
      return (["left", "right"] as const).map((side) => {
        const answer = side === "left" ? a : b;
        const surface = side === "left" ? ma : mb;
        assert.ok(answer.value && surface.value);
        const { span } = answer.value;
        const grip = site(`${side}Rein`);
        const bit = site(`${side}Bit`);
        const offset = local(grip, span.from);
        const neck = part("neck");
        const hand = local(neck, grip.translation);
        return {
          side, angle, grip: grip.translation, mouth: local(part("head"), bit.translation),
          bit: bit.translation, offset, span,
          margin: Math.sqrt(hand.x * hand.x + hand.z * hand.z) - guideRadius,
          clearance: radialDistance(surface.value.mesh, neck) - neckRadius,
          findings: [placed, answer, surface].flatMap((r) => [
            ...(r.warnings ?? []), ...(r.success ? [] : r.errors),
          ]).map(({ path, reason }) => `${path} ${reason}`),
        };
      });
    };
    const model = equip(0.08);
    const rest = read(model, 0);
    const failures: string[] = [];
    // The axes of this fixture stay in the YZ plane. Changing only the lateral
    // grip coordinate therefore puts its centre exactly on the guide.
    const inside = read(model, -60)[0]!;
    assert.ok(inside.margin < 0);
    const distance = inside.margin + guideRadius;
    const tangent = Math.sqrt(guideRadius * guideRadius - distance * distance + inside.grip.x * inside.grip.x);
    const boundary = read(equip(tangent), -60);
    const samples = [-70, -60, -50, -40, -30, -20, -10, 0, 15, 30, 60, 90, 120, 150, 180]
      .map((angle) => read(model, angle));
    assert.deepEqual(read(model, 0), rest);
    for (const row of boundary) assert.ok(Math.abs(row.margin) < 1e-10);
    for (const pair of [...samples, boundary])
      for (const [i, row] of pair.entries()) {
        const { angle, side, grip, mouth, offset, span, bit, margin, clearance, findings } = row;
        const label = JSON.stringify({ side, angle, margin, clearance, slack: span.slack, findings });
        for (const axis of ["x", "y", "z"] as const) {
          if (pair !== boundary) assert.equal(grip[axis], rest[i]!.grip[axis], label);
          assert.ok(Math.abs(mouth[axis] - rest[i]!.mouth[axis]) < 1e-10, label);
          assert.ok(Math.abs(span.to[axis] - bit[axis]) < 1e-10, label);
        }
        assert.ok(Math.abs(offset.x + saddle.reins.grip / 2) < 1e-10, label);
        assert.ok(Math.abs(offset.y) < 1e-10 && Math.abs(offset.z) < 1e-10, label);
        assert.equal(span.slack, length !== undefined && span.length < length, label);
        if (((pair !== boundary && margin < 0) || clearance < 0) && !findings.some((s) => s.includes(`rein-${side}`)))
          failures.push(label);
      }
    assert.deepEqual(failures, []);
  });

for (const detail of ["low", "high"] as const)
  test(`the ${detail} reins report finite neck contact separately from an extended guide at both grip lengths`, () => {
    const failures: string[] = [];
    const body = { ...horse.body, neck: { ...horse.body.neck, radius: 0.08 } };
    const radius: number = horse.withersHeight * body.neck.radius;
    // Keep the length between the held centre and the bit fixed while changing the tail.
    for (const loose of [false, true]) for (const grip of [saddle.reins.grip, saddle.reins.width]) {
      const length = loose ? 1.2 + (grip - saddle.reins.grip) / 2 : undefined;
      const reins = { ...saddle.reins, grip, length };
      const tack = { ...saddle, reins, fittings: { reins: { apart: 0.08 } } };
      const eq = prepareArchetype(Equid.equid("equid", { ...horse, body, tack, detail }, 17), {
        tables: ["pose", "span", "mesh"],
      });
      const measure = measureArchetypeJoin(eq.publication);
      for (const angle of [0, -60, 120, 150, 180]) {
        const state = { neck: [angle, 0, 0] };
        const [placed, left, right, a, b] = eq.reader.batch([
          { type: "pose", state },
          { type: "span", line: "rein-left", state },
          { type: "span", line: "rein-right", state },
          { type: "mesh", part: "rein-left", state },
          { type: "mesh", part: "rein-right", state },
        ]);
        const pose = placed.value;
        assert.ok(pose);
        const neck = pose.parts.find(({ id }) => id === "neck")!.transform!;
        for (const side of ["left", "right"] as const) {
          const line = `rein-${side}`;
          const response = side === "left" ? left : right;
          const surface = side === "left" ? a : b;
          assert.ok(response.value && surface.value);
          const { span } = response.value;
          const gap = radialDistance(surface.value.mesh, neck) - radius;
          const { relation } = measure(pose, "neck", line);
          const { rotation: q, translation: p } = neck;
          const tail = AutoMovieGeometryQuaternion.rotateVector(
            { x: -q.x, y: -q.y, z: -q.z, w: q.w },
            { x: span.from.x - p.x, y: span.from.y - p.y, z: span.from.z - p.z },
          );
          const tip = Math.sqrt(tail.x * tail.x + tail.z * tail.z) - radius - reins.width / 2;
          const findings = [placed, response, surface].flatMap((result) => [
            ...(result.warnings ?? []), ...(result.success ? [] : result.errors),
          ]).map(({ path, reason }) => `${path} ${reason}`);
          const label = JSON.stringify({ angle, grip, side, slack: span.slack, gap, tip, relation, findings });
          if (angle === 0) {
            assert.equal(relation, "apart", label);
            assert.ok(gap >= 0, label);
          }
          if ((gap < 0 || relation === "crossing" || relation === "contained") &&
            !findings.some((message) => message.includes(line))) failures.push(label);
        }
      }
    }
    assert.deepEqual(failures, []);
  });

for (const detail of ["low", "high"] as const)
  test(`the ${detail} reins catch a support first reached by the hanging run`, () => {
    const failures: string[] = [];
    const radius = 0.08 * horse.withersHeight;
    const body = { ...horse.body, neck: { ...horse.body.neck, radius: 0.08 } };
    for (const length of [undefined, 1.2]) {
      const tack = { ...saddle, reins: { ...saddle.reins, length } };
      const input = Equid.equid("equid", { ...horse, body, tack, detail }, 17);
      const lines = input.lines!.map((line) => {
        if (line.id !== "rein-left" && line.id !== "rein-right") return line;
        const { through: _guide, ...free } = line;
        return free;
      });
      const options = { tables: ["pose", "span", "mesh"] } as const;
      const guided = prepareArchetype(input, options);
      const free = prepareArchetype({ ...input, lines }, options);
      const state = { neck: [180, 0, 0] };
      for (const side of ["left", "right"]) {
        const line = `rein-${side}`;
        const read = (model: typeof guided) => {
          const request = { type: "mesh", part: line, state } as const;
          const [surface, span, placed, repeated] = model.reader.batch([
            request, { type: "span", line, state }, { type: "pose", state }, request,
          ]);
          assert.deepEqual(repeated, surface);
          assert.ok(placed.value && surface.value && span.value);
          const pose = placed.value;
          const neck = pose.parts.find(({ id }) => id === "neck")!.transform!;
          const { translation: p, rotation: q } = neck;
          const site = (name: string) => pose.affordances.find(({ id }) => id === name)!.frame.translation;
          const grip = site(`${side}Rein`);
          const bit = site(`${side}Bit`);
          // Both anchors lie strictly on the same side of a tangent plane.
          // The straight part between them therefore cannot hit this guide.
          const localZ = (v: IAutoMovieVector3) => AutoMovieGeometryQuaternion.rotateVector(
            { x: -q.x, y: -q.y, z: -q.z, w: q.w },
            { x: v.x - p.x, y: v.y - p.y, z: v.z - p.z },
          ).z;
          const z = [localZ(grip), localZ(bit)];
          const limit = radius + tack.reins.width / 2;
          assert.ok(z.every((v) => v > limit) || z.every((v) => v < -limit), JSON.stringify(z));
          const gap = radialDistance(surface.value.mesh, neck) - radius;
          const { relation } = measureArchetypeJoin(model.publication)(pose, "neck", line);
          return { grip, bit, z, gap, relation, span: span.value.span, mesh: surface.value.mesh };
        };
        const a = read(guided);
        const b = read(free);
        assert.deepEqual(a.grip, b.grip);
        assert.deepEqual(a.bit, b.bit);
        assert.ok(Math.abs(a.span.length - b.span.length) < 1e-10);
        assert.equal(a.span.slack, length !== undefined);
        if (length === undefined) {
          assert.ok(a.gap > 0 && a.relation === "apart");
          assert.deepEqual(a, b);
        } else {
          assert.ok(b.gap < 0 && b.relation === "crossing");
          const same = isDeepStrictEqual(a.mesh, b.mesh);
          if (same || a.gap < 0 || a.relation === "crossing" || a.relation === "contained")
            failures.push(JSON.stringify({ side, same, z: a.z, free: b.gap, guided: a.gap, relation: a.relation }));
        }
      }
    }
    assert.deepEqual(failures, []);
  });

test("bounds the two neck pitch intervals where the held point enters the extended guide", () => {
  const { asin, atan2, cos, degrees, hypot, radians, sin } = AutoMovieGeometryMath;
  const { rotateVector } = AutoMovieGeometryQuaternion;
  const pole = { rise: 0.27, ahead: 0.27 };
  const neck = { root: 0.06, radius: 0.08 };
  const body = { ...horse.body, neck, head: { ...horse.body.head, poll: pole } };
  const reins = { apart: 0.08, rise: 0.15, short: 0.1 };
  const tack = { ...saddle, fittings: { reins } };
  const h = horse.withersHeight;
  const guide = neck.radius * h + saddle.reins.width / 2;
  const length = hypot(pole.rise + neck.root, pole.ahead) * h;
  // Measured from the root of the neck. The hand is fixed while the neck pitches about X.
  const rise = neck.root * h + reins.rise;
  const arm = hypot(rise, reins.short);
  const pitch = degrees(atan2(-reins.short, rise) - atan2(pole.ahead, pole.rise + neck.root));
  const reach = degrees(asin(Math.sqrt(guide * guide - reins.apart * reins.apart) / arm));
  const low = -70, high = 180;
  assert.ok(pitch - reach < low && low < pitch && pitch + reach < 0);
  assert.ok(pitch + 180 - reach > 0 && pitch + 180 + reach < high);
  for (const detail of ["low", "high"] as const) {
    const eq = prepareArchetype(Equid.equid("equid", { ...horse, body, tack, detail }, 17), {
      tables: ["pose"],
    });
    for (const angle of [low, pitch, pitch + reach, 0, pitch + 180 - reach, pitch + 180, pitch + 180 + reach, high]) {
      const result = eq.reader.read({ type: "pose", state: { neck: [angle, 0, 0] } });
      const pose = result.value;
      assert.ok(pose);
      const { translation: p, rotation: q } = pose.parts.find(({ id }) => id === "neck")!.transform!;
      const delta = radians(angle - pitch);
      const along = arm * cos(delta);
      const radial = hypot(reins.apart, arm * sin(delta));
      for (const side of ["left", "right"]) {
        const grip = pose.affordances.find(({ id }) => id === `${side}Rein`)!.frame.translation;
        const hand = rotateVector({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, {
          x: grip.x - p.x, y: grip.y - p.y, z: grip.z - p.z,
        });
        const label = JSON.stringify({ detail, angle, side, hand, radial, along });
        assert.ok(Math.abs(hypot(hand.x, hand.z) - radial) < 1e-10, label);
        assert.ok(Math.abs(hand.y + length / 2 - along) < 1e-10, label);
        if (angle === low || angle === pitch || angle === pitch + 180) {
          assert.ok(radial < guide, label);
          assert.equal(along >= 0 && along <= length, angle < 0, label);
        } else if (angle === 0 || angle === high) assert.ok(radial > guide, label);
        else assert.ok(Math.abs(radial - guide) < 1e-10, label);
      }
    }
  }
});

test("a neck axis passing through a face has zero clearance even when all its edges miss", () => {
  const neck: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  // Each side is farther than half a metre from the axis.
  const face: IAutoMovieMesh = {
    positions: [2, 0, 0, -2, 0, 2, -2, 0, -2],
    indices: null, normals: null, uvs: null, skin: null,
  };
  for (const indices of [null, [0, 2, 1]]) {
    assert.equal(radialDistance({ ...face, indices }, neck), 0);
    const outside = { ...neck, translation: { x: 3, y: 0, z: 0 } };
    assert.equal(radialDistance({ ...face, indices }, outside), 1);
  }
  // A vertical face can project to a single line away from the axis.
  assert.equal(radialDistance({ ...face, positions: [1, 0, 0, 2, 0, 0, 2, 1, 0] }, neck), 1);
});

/** Distance from the neck axis to the closest point of any drawn triangle. */
function radialDistance(mesh: IAutoMovieMesh, neck: IAutoMovieTransform): number {
  const { translation, rotation: q } = neck;
  // This fixture pitches its neck about X. Project into its local XZ plane.
  assert.ok(q.y === 0 && q.z === 0);
  const p = mesh.positions;
  const points = Array.from({ length: p.length / 3 }, (_, i) => ({
    x: p[3 * i]! - translation.x,
    z: (p[3 * i + 2]! - translation.z) * (1 - 2 * q.x * q.x)
      - (p[3 * i + 1]! - translation.y) * (2 * q.x * q.w),
  }));
  const indices = mesh.indices ?? points.map((_, i) => i);
  assert.ok(indices.length > 0);
  let least = Infinity;
  for (let i = 0; i < indices.length; ++i) {
    const a = points[indices[i]!]!;
    const b = points[indices[i % 3 === 2 ? i - 2 : i + 1]!]!;
    if (i % 3 === 0) {
      // Either winding can enclose the projected axis. Edges also cover degenerate projections.
      const c = points[indices[i + 2]!]!;
      const ab = a.x * b.z - a.z * b.x;
      const bc = b.x * c.z - b.z * c.x;
      const ca = c.x * a.z - c.z * a.x;
      if ((ab > 0 && bc > 0 && ca > 0) || (ab < 0 && bc < 0 && ca < 0)) return 0;
    }
    const x = b.x - a.x;
    const z = b.z - a.z;
    const squared = x * x + z * z;
    const t = squared === 0 ? 0 : Math.max(0, Math.min(1, -(a.x * x + a.z * z) / squared));
    const u = a.x + t * x;
    const v = a.z + t * z;
    least = Math.min(least, u * u + v * v);
  }
  return Math.sqrt(least);
}
