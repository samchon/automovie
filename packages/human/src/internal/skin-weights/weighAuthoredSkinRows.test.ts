import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieHumanParameters, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F_AVERAGE_PARAMETERS } from "../../executable/F_AVERAGE_PARAMETERS";
import { HUMAN_CAST } from "../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyLawLimbInputs } from "../body-anatomy/body-law/humanBodyLawLimbInputs";
import { quantizeSkinWeightsU16 } from "../skin-rig/archive/quantizeSkinWeightsU16";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import type { IWeighAuthoredSkinRowsInput } from "./IWeighAuthoredSkinRowsInput";
import { bindAuthoredSkinWeights } from "./weighAuthoredSkinRows";

const still = { x: 0, y: 0, z: 0, w: 1 };

function shafts(
  params: IAutoMovieHumanParameters,
  limb: "Arm" | "Leg",
  stations: number,
  scale: number = 1,
  sides: number = 1,
): IWeighAuthoredSkinRowsInput {
  const anatomy = humanBodyAnatomyPrepare(params);
  const { arms, legs, feet } = humanBodyLawLimbInputs(anatomy);
  const upper: number = scale * (limb === "Arm" ? arms.upper.left : legs.left.hip - legs.left.knee) / 1000;
  const lower: number = scale * (limb === "Arm" ? arms.lower.left : legs.left.knee - feet.left.ankle) / 1000;
  const girth: number = limb === "Arm" ? anatomy.measures.elbowCircumference : anatomy.measures.kneeCircumference;
  const radius: number = scale * girth / (2000 * Math.PI);
  const palette: string[] = [];
  const owners: string[] = [];
  const parents = new Map<string, string | null>();
  const ends = new Map<string, IAutoMovieVector3[]>();
  const rest = [];
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  const n: number = (2 * stations + 1) * sides;
  const partners = new Int32Array(2 * n);
  for (const [i, side] of (["left", "right"] as const).entries()) {
    const z: number = (i === 0 ? -1 : 1) * 3 * radius;
    const at = (y: number): IAutoMovieVector3 => ({ x: 0, y, z });
    const parent: string = side + "Upper" + limb;
    const child: string = side + "Lower" + limb;
    palette.push(parent, child);
    owners.push(limb.toLowerCase() + "." + side);
    parents.set(parent, null);
    parents.set(child, parent);
    ends.set(child, [at(-lower)]);
    rest.push(
      { bone: parent, localRotation: still, worldRotation: still, worldPosition: at(upper) },
      { bone: child, localRotation: still, worldRotation: still, worldPosition: at(0) },
    );
    for (let k: number = -stations; k <= stations; ++k) {
      const t: number = k / stations;
      const row: number = i * n + (k + stations) * sides;
      for (let j: number = 0; j < sides; ++j) {
        const theta: number = 2 * Math.PI * j / sides;
        positions.push(radius * Math.cos(theta), -t * (t < 0 ? upper : lower),
          z + (i === 0 ? -1 : 1) * radius * Math.sin(theta));
        coordinates.push(i, k + stations, j / sides);
        partners[row + j] = row + j + (i === 0 ? n : -n);
        if (sides === 1 || k === stations) continue;
        const a: number = row + j;
        const b: number = row + (j + 1) % sides;
        if (i === 0) indices.push(a, a + sides, b, b, a + sides, b + sides);
        else indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
  }
  return {
    positions, indices, rest, palette, owners, coordinates, parents, ends, partners,
    held: new Map(), given: new Map(), helpers: [], plates: new Int32Array(2 * n).fill(-1),
  };
}

function bind(input: IWeighAuthoredSkinRowsInput): ReturnType<typeof bindAuthoredSkinWeights> {
  return bindAuthoredSkinWeights({ ...input, basePaletteCount: input.palette.length, pivotCarriers: [] });
}

test.each([8, 16])("the hinge section and seam share one triangle survey across %i intervals", (stations) => {
  const input = shafts(F_AVERAGE_PARAMETERS, "Arm", stations, 1, 8);
  const half = input.plates.length / 2;
  const first = bind(input);
  for (const joined of [false, true]) {
    const corners = Array.from(input.indices);
    // The first two rows share an owner. The third starts a seam.
    if (joined) corners.push(0, 8 * stations, half);
    const control = bind({ ...input, indices: corners });
    if (joined) assert.notDeepEqual(control.weights, first.weights);
    else assert.deepEqual(control, first);
    let reads = 0;
    const indices = new Proxy(corners, {
      get(data, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(data, key);
      },
    });
    assert.deepEqual(bind({ ...input, indices }), control);
    // Only a seam needs another pass to fill adjacency for diffusion.
    assert.ok(reads <= corners.length * (joined ? 2 : 1), `${reads} corner reads`);
  }
});

test.each([16, 32])("a bent, twisted forearm keeps its concave section across %i intervals", (count) => {
  const arm = "leftLowerArm";
  const at = (fraction: number) => ({ x: 0, y: -fraction, z: 0 });
  const corners = [[4, 0], [1, 1], [0, 3], [-4, 0], [0, -3]] as const;
  const positions: number[] = [];
  const coordinates: number[] = [];
  for (let row = 0; row <= count; ++row)
    for (const [j, [x, z]] of corners.entries()) {
      positions.push(x / 100, -row / count, z / 100);
      coordinates.push(0, row, j / corners.length);
    }
  // A rigid neighbour coincides with a moving material point.
  positions.push(0.04, -1, 0);
  coordinates.push(1, 0, 0);

  function pose(palette: string[], reach: number): number[] {
    const helpers = [0, 0.5, 0.5, 1].map((fraction, i) => ({
      bone: "station" + i, parent: arm,
      rest: { translation: at(reach * fraction), rotation: still, scale: { x: 1, y: 1, z: 1 } },
      constraint: { flexion: null, abduction: null, twist: null },
      segmentTwist: { parent: null, end: null, fraction },
    }));
    const rest = palette.map((bone) => ({
      bone, localRotation: still, worldRotation: still,
      worldPosition: helpers.find((h) => h.bone === bone)?.rest.translation ?? at(0),
    }));
    const { weights, boneIndices, borrowed, pivots } = bind({
      positions, coordinates, indices: [], owners: ["arm.left", "nose"], palette, rest, helpers,
      parents: new Map([[arm, null], ["head", null]]), ends: new Map([[arm, [at(1)]]]),
      held: new Map(), given: new Map(), plates: new Int32Array(positions.length / 3).fill(-1),
    });
    assert.deepEqual(borrowed, []);
    assert.ok(pivots.every((p) => p === -1));
    for (let v = 0; v < positions.length / 3 - 1; ++v) {
      const t = reach === 0 ? 0 : Math.floor(v / corners.length) / count;
      // The second coincident helper starts the interval after the midpoint.
      const start = t < 0.5 ? 0 : 2;
      const share = t < 0.5 ? 2 * t : 2 * t - 1;
      const row = new Array<number>(palette.length).fill(0);
      for (let k = 8 * v; k < 8 * v + 8; ++k) row[boneIndices[k]!]! += weights[k]!;
      const expected = new Array<number>(palette.length).fill(0);
      expected[palette.indexOf("station" + start)] = 1 - share;
      expected[palette.indexOf("station" + (start + 1))] = share;
      assert.deepEqual(row, expected);
    }
    const skin = AutoMovieGeometrySkinning.prepareSkinMesh({
      positions, indices: [], normals: null, uvs: null,
      skin: { method: "dual-quaternion", joints: palette, influences: 8, boneIndices,
        weights: quantizeSkinWeightsU16(weights, 8) },
    }, rest);
    return skin(rest.map((bone) => {
      if (bone.bone === "head") return bone;
      // Bend about +Z through 90 degrees after twisting about local +Y.
      const distance = -bone.worldPosition.y;
      const half = (15 + 60 * distance) * Math.PI / 360;
      const c = Math.SQRT1_2 * Math.cos(half);
      const s = Math.SQRT1_2 * Math.sin(half);
      return { ...bone, worldPosition: { x: distance, y: 0, z: 0 },
        worldRotation: { x: -s, y: s, z: c, w: c } };
    }));
  }

  const palette = ["station3", "head", arm, "station1", "station0", "station2"];
  const posed = pose(palette, 1);
  assert.deepEqual(pose([...palette].reverse(), 1), posed);
  const short = pose(palette, 0);
  assert.deepEqual(posed.slice(-3), positions.slice(-3));
  assert.deepEqual(short.slice(-3), positions.slice(-3));
  for (let row = 0; row <= count; ++row) {
    for (const [j, [x, z]] of corners.entries()) {
      const a = 3 * (row * corners.length + j);
      const next = (j + 1) % corners.length;
      const b = 3 * (row * corners.length + next);
      const [u, v] = corners[next]!;
      // The transverse axes are now Y and Z. Check every signed sector so
      // a collapse of the inward corner cannot hide behind the convex hull.
      const area = posed[a + 1]! * posed[b + 2]! - posed[a + 2]! * posed[b + 1]!;
      assert.ok(Math.abs(area - (x * v - z * u) / 10000) < 1e-12);
      assert.ok(Math.abs(Math.hypot(posed[a + 1]!, posed[a + 2]!) - Math.hypot(x, z) / 100) < 1e-12);
      assert.ok(Math.abs(posed[a]! - row / count) < 1e-12);
    }
  }
  const tip = 3 * count * corners.length;
  assert.ok(posed[tip + 2]! < short[tip + 2]!);
});

test.each(["Arm", "Leg"] as const)("a cylindrical %s keeps its hinge weights under scaling and subdivision", (limb): void => {
  function sample(scale: number, refinement: number): number[] {
    const sides: number = 8 * refinement;
    const stations: number = 16 * refinement;
    const input = shafts(F_AVERAGE_PARAMETERS, limb, stations, scale, sides);
    const visits = new Uint8Array(input.positions.length / 3);
    const coordinates = new Proxy(input.coordinates, {
      get(data, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) {
          const vertex = Math.floor(Number(key) / 3);
          ++visits[vertex]!;
        }
        return Reflect.get(data, key);
      },
    });
    const { boneIndices, weights } = bind({ ...input, coordinates });
    // The joint section and the seam can share a single owner lookup.
    assert.ok(visits.every((count) => count <= 1), `owner reads: ${Math.max(...visits)}`);
    const samples: number[] = [];
    for (let row: number = 0; row <= 2 * stations; row += refinement) {
      for (let j: number = 0; j < sides; j += refinement) {
        const base: number = 8 * (row * sides + j);
        let child: number = 0;
        for (let k: number = base; k < base + 8; ++k) if (boneIndices[k] === 1) child += weights[k]!;
        if (row === 0 || row === 2 * stations) assert.equal(child, row === 0 ? 0 : 1);
        if (row === stations) assert.ok(child > 0 && child < 1);
        samples.push(child);
      }
    }
    return samples;
  }
  const reference = sample(1, 1);
  // Compare the same physical samples to within one quantized skin weight.
  for (const [scale, refinement] of [[0.5, 1], [2, 1], [1, 2]] as const) {
    const current = sample(scale, refinement);
    assert.equal(current.length, reference.length);
    for (const [i, weight] of current.entries())
      assert.ok(Math.abs(weight - reference[i]!) <= 1 / 65535, `scale ${scale}, subdivision ${refinement}, sample ${i}`);
  }
});

for (const [name, params] of [
  ["f-average", F_AVERAGE_PARAMETERS],
  ["eli", HUMAN_CAST.eli!.parameters],
  ["small woman", HUMAN_TEST_PEOPLE.smallWoman.params],
  ["large man", HUMAN_TEST_PEOPLE.largeMan.params],
] as const) {
  test.each(["Arm", "Leg"] as const)(`${name} %s bends at the hinge and keeps both shafts straight`, (limb): void => {
    const intervals: number = 8;
    const input = shafts(params, limb, intervals);
    const { weights, boneIndices, pivots, borrowed } = bind(input);
    assert.deepEqual(borrowed, []);
    assert.ok(pivots.every((p) => p === -1));
    let previous: number = 0;
    for (let i: number = 0; i <= 2 * intervals; ++i) {
      const shares: number[] = [0, 0];
      for (let j: number = 8 * i; j < 8 * (i + 1); ++j) {
        const slot: number = boneIndices[j]!;
        assert.ok(slot === 0 || slot === 1);
        assert.ok(weights[j]! >= 0);
        shares[slot] = shares[slot]! + weights[j]!;
      }
      assert.ok(Math.abs(shares[0]! + shares[1]! - 1) < 1e-12);
      assert.ok(shares[1]! >= previous);
      previous = shares[1]!;
      if (i === intervals) assert.ok(shares[0]! > 0 && shares[1]! > 0);
      // Use the outer half of each shaft beyond the two-radius hinge zone.
      const radius: number = input.positions[3 * i]!;
      const distance: number = Math.abs(input.positions[3 * i + 1]!);
      if (Math.abs(i - intervals) <= intervals / 2 || distance <= 2 * radius) continue;
      // A 90-degree turn about the common pivot blends the identity and
      // quarter-turn quaternions. Bound the resulting chord error on each
      // shaft by the positional tolerance of 0.5% of that bone's length.
      const own: number = i < intervals ? 0 : 1;
      const sine: number = Math.SQRT1_2 * shares[1 - own]!;
      const lever: number = Math.hypot(radius, distance);
      const length: number = Math.abs(input.positions[6 * intervals * own + 1]!);
      const drift: number = 2 * lever * sine / Math.hypot(shares[own]! + sine, sine);
      assert.ok(drift <= 0.005 * length, `station ${i}, drift ${1000 * drift} mm on ${1000 * length} mm`);
    }
  });
}

test.each([
  ["Arm", 90, 0], ["Arm", 150, 0], ["Arm", 150, -0.4], ["Arm", 150, 0.4],
  ["Leg", 150, 0], ["Leg", 150, -0.4], ["Leg", 150, 0.4],
] as const)("%s bent by its whole range of %i degrees keeps every section and turns no strip back, with the skin %f radii off the joint", (limb, degrees, offset): void => {
  const stations: number = 24;
  const sides: number = 16;
  const base = shafts(F_AVERAGE_PARAMETERS, limb, stations, 1, sides);
  const radius: number = base.positions[0]!;
  const body = {
    ...base,
    positions: Array.from(base.positions, (x, i) => i % 3 === 0 ? x + offset * radius : x),
  };
  const lower = (bone: string): boolean => bone.endsWith("Lower" + limb);
  // A turn about +Z carries a hanging shaft towards +X.
  const axes = { flexion: { x: 0, y: 0, z: 1 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 1, z: 0 } };
  const range = {
    bones: body.palette.map((bone) => ({
      bone, parent: body.parents.get(bone)!,
      rest: { translation: { x: 0, y: 0, z: 0 }, rotation: still, scale: { x: 1, y: 1, z: 1 } },
      constraint: lower(bone) ? { flexion: { min: 0, max: degrees }, abduction: null, twist: null } : null,
    })),
    jointAxes: Object.fromEntries(body.palette.map((bone) => [bone, axes])),
  };
  const half: number = degrees * Math.PI / 360;
  const turned = { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };

  /** The least step of a posed strip along its limb, over the radius, with the sections checked. */
  function advance({ weights, boneIndices }: ReturnType<typeof bind>): number {
    const posed = AutoMovieGeometrySkinning.prepareSkinMesh({
      positions: body.positions, indices: Array.from(body.indices), normals: null, uvs: null,
      skin: {
        method: "dual-quaternion", joints: [...body.palette], influences: 8, boneIndices,
        weights: quantizeSkinWeightsU16(weights, 8),
      },
    }, body.rest)(body.rest.map((bone) => lower(bone.bone) ? { ...bone, worldRotation: turned } : bone));
    let least: number = Infinity;
    for (let row: number = 0; row < posed.length / (3 * sides); ++row) {
      const at = (r: number, j: number): [number, number] => {
        const v: number = 3 * (r * sides + j);
        return [posed[v]!, posed[v + 1]!];
      };
      const across = (r: number): [number, number] => {
        const [[ax, ay], [bx, by]] = [at(r, 0), at(r, sides / 2)];
        return [ax - bx, ay - by];
      };
      const [x, y] = across(row);
      assert.ok(Math.abs(Math.hypot(x, y) / (2 * radius) - 1) < 1e-9, `row ${row} is ${Math.hypot(x, y)} m broad`);
      if (row % (2 * stations + 1) === 2 * stations) continue;
      const [nx, ny] = across(row + 1);
      // The way along the limb is square to the mean breadth of the two sections.
      const [tx, ty] = [y + ny, -x - nx];
      for (let j: number = 0; j < sides; ++j) {
        const [[ax, ay], [bx, by]] = [at(row, j), at(row + 1, j)];
        least = Math.min(least, ((bx - ax) * tx + (by - ay) * ty) / (Math.hypot(tx, ty) * radius));
      }
    }
    return least;
  }
  assert.ok(advance(bind({ ...body, ...range })) > 0);
  // The transition of a limb half as thick folds the inner side of this one over.
  const thin = Array.from(base.positions, (x, i) => i % 3 === 0 ? x / 2 : x);
  assert.ok(advance(bind({ ...body, ...range, positions: thin })) < 0);
});

test.each([8, 16])("binds each mirrored shaft pair once across %i intervals per bone", (count): void => {
  const input = shafts(F_AVERAGE_PARAMETERS, "Arm", count);
  const n: number = 2 * count + 1;
  let boneReads: number = 0;
  const rest = input.rest.map((bone) => ({
    ...bone,
    get worldPosition() {
      ++boneReads;
      return bone.worldPosition;
    },
  }));
  const visits = new Uint32Array(2 * n);
  const positions = new Proxy(input.positions, {
    get(rows, key) {
      if (typeof key === "string" && /^\d+$/.test(key)) {
        const v: number = Math.floor(Number(key) / 3);
        visits[v] = visits[v]! + 1;
      }
      return Reflect.get(rows, key);
    },
  });
  const control = bind({ ...input, partners: undefined });
  // Binding each side separately prepares the same joint table twice.
  for (const side of [0, 1]) {
    const begin: number = side * n;
    const slice = (rows: ArrayLike<number>): number[] => Array.from(rows).slice(3 * begin, 3 * (begin + n));
    const single = bind({
      ...input, rest, positions: slice(input.positions), coordinates: slice(input.coordinates),
      plates: input.plates.slice(begin, begin + n), partners: undefined,
    });
    assert.deepEqual(single.weights, control.weights.slice(8 * begin, 8 * (begin + n)));
    assert.deepEqual(single.boneIndices, control.boneIndices.slice(8 * begin, 8 * (begin + n)));
  }
  // Locate joints, form parent bars, apply explicit ends, fill free ends
  // and index the twist readers. None depends on the vertex count.
  const setup: number = 5 * rest.length;
  assert.ok(boneReads > setup);
  boneReads = 0;
  assert.deepEqual(bind({ ...input, rest, positions }), control);
  assert.ok(boneReads <= setup, `${boneReads} joint reads`);
  // Check the pair once. Only the first side needs another xyz read to
  // evaluate the distance to the bones.
  assert.ok(visits.every((reads, v) => reads <= (v < n ? 6 : 3)), visits.join(","));
});

test("a unilateral elbow edit invalidates mirrored binding without changing the opposite arm", (): void => {
  const input = shafts(F_AVERAGE_PARAMETERS, "Arm", 8);
  const first = bind(input);
  const rest = input.rest.map((bone) => bone.bone === "rightLowerArm"
    ? { ...bone, worldPosition: { ...bone.worldPosition, y: 0.01 } }
    : bone);
  const edited = bind({ ...input, rest });
  assert.deepEqual(edited, bind({ ...input, rest, partners: undefined }));
  const half: number = first.weights.length / 2;
  assert.deepEqual(edited.weights.slice(0, half), first.weights.slice(0, half));
  assert.notDeepEqual(edited.weights.slice(half), first.weights.slice(half));
  const partner: number = input.partners![8]!;
  const held = new Map([[partner, 3]]);
  const fixed = bind({ ...input, held });
  assert.deepEqual(fixed, bind({ ...input, held, partners: undefined }));
  assert.equal(fixed.weights[8 * partner], 1);
  assert.equal(fixed.boneIndices[8 * partner], 3);
  assert.deepEqual(fixed.weights.slice(0, half), first.weights.slice(0, half));
  assert.deepEqual(bind(input), first);
});

function web(hand: boolean, rows: number): IWeighAuthoredSkinRowsInput {
  const palette = hand ? ["leftHand", "leftRingProximal", "leftLittleProximal"]
    : ["leftFoot", "leftToe4Proximal", "leftToe5Proximal"];
  const owners = hand ? ["finger.left.ring", "finger.left.pinky"] : ["toe.left.4", "toe.left.5"];
  const rest = palette.map((bone, i) => ({
    bone, localRotation: still, worldRotation: still,
    worldPosition: { x: i ? 0 : -0.05, y: 0, z: i === 1 ? -0.09 : i === 2 ? -0.11 : -0.1 },
  }));
  const positions: number[] = [], coordinates: number[] = [], indices: number[] = [];
  for (let i = 0; i < rows; ++i) {
    const v = 2 * i;
    for (const digit of [0, 1]) {
      positions.push(0.014 * i / rows, 0.004, digit ? -0.11 : -0.09);
      coordinates.push(digit, i, 0);
    }
    if (i > 0) indices.push(v - 2, v, v - 1, v - 1, v, v + 1);
  }
  return {
    positions, coordinates, indices, palette, owners, rest,
    parents: new Map(palette.map((bone, i) => [bone, i ? palette[0]! : null])),
    ends: new Map(), given: new Map(), held: new Map(), helpers: [], plates: new Int32Array(2 * rows).fill(-1),
  };
}

test.each([8, 16])("digit webs keep each ray isolated without rereading positions across %i rows", (rows): void => {
  for (const hand of [true, false]) {
    const input = web(hand, rows);
    const visits = new Uint8Array(input.positions.length);
    const positions = new Proxy(input.positions, {
      get(data, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++visits[Number(key)]!;
        return Reflect.get(data, key);
      },
    });
    const result = bind({ ...input, positions });
    assert.deepEqual(result, bind(input));
    assert.notDeepEqual(result.weights, bind({ ...input, indices: [] }).weights);
    // The web needs the rest point for its bars. Its neighbours and the
    // identities of the two digits determine every further transfer.
    assert.ok(visits.every((reads) => reads <= 1), visits.join(","));
    for (let v = 0; v < 2 * rows; ++v) {
      let own = 0, total = 0;
      for (let k = 8 * v; k < 8 * v + 8; ++k) {
        const weight = result.weights[k]!;
        const slot = result.boneIndices[k]!;
        if (slot === 1 + v % 2) own += weight;
        else if (slot !== 0) assert.equal(weight, 0);
        total += weight;
      }
      assert.ok(own > 0);
      assert.ok(Math.abs(total - 1) < 1e-6);
    }
  }
});

for (const rows of [8, 16]) {
  test(`rigid nails keep separate pivots on one toe carrier across ${rows} rows`, () => {
    const input = web(false, rows);
    const palette = ["leftFoot", "leftToes", "leftToe4Proximal", "leftToe5Proximal"];
    const rest = [input.rest[0]!, { ...input.rest[1]!, bone: "leftToes" }, ...input.rest.slice(1)];
    const prepare = (plates: Int32Array) => bindAuthoredSkinWeights({
      ...input, palette, rest, plates,
      given: new Map([["leftToes", "leftToe4Proximal"]]),
      basePaletteCount: 2, pivotCarriers: [1, 1],
      held: new Map([[2 * rows - 2, 0]]),
    });
    const bare = prepare(input.plates);
    for (const nails of [true, false]) {
      const ids = input.plates.slice();
      if (nails)
        for (let v = rows; v < ids.length; ++v) ids[v] = v % 2 ? 42 : 0;
      const visits = new Uint8Array(ids.length);
      const result = prepare(new Proxy(ids, {
        get(data, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits[Number(key)]!;
          return Reflect.get(data, key);
        },
      }));
      if (!nails) assert.deepEqual(result, bare);
      else {
        assert.notDeepEqual(result, bare);
        for (let v = rows; v < ids.length; ++v) {
          const base: number = 8 * v;
          assert.equal(result.boneIndices[base], 1);
          assert.equal(result.pivots[base], v % 2);
          assert.equal(result.weights[base], 1);
          assert.ok(result.weights.slice(base + 1, base + 8).every((w) => w === 0));
          assert.ok(result.pivots.slice(base + 1, base + 8).every((p) => p === -1));
        }
      }
      assert.ok(visits.every((reads) => reads <= 1), visits.join(","));
    }
    assert.deepEqual(prepare(input.plates), bare);
  });
}

function armpit(side: "left" | "right"): IWeighAuthoredSkinRowsInput {
  const z = side === "left" ? -1 : 1;
  const palette = ["chest", "leftUpperArm", "rightUpperArm"];
  const rest = palette.map((bone, i) => ({
    bone, worldRotation: still, localRotation: still,
    worldPosition: { x: 0, y: i ? 1.4 : 1.15, z: i === 1 ? -0.18 : i === 2 ? 0.18 : 0 },
  }));
  const positions: number[] = [], coordinates: number[] = [], indices: number[] = [];
  for (const y of [1.18, 1.26, 1.32, 1.38]) {
    const v = positions.length / 3;
    for (const owner of [0, 1]) {
      positions.push(0.02, y, (owner ? 0.19 : 0.15) * z);
      coordinates.push(owner, v, 0);
    }
    if (v > 0) indices.push(v - 2, v, v - 1, v - 1, v, v + 1);
  }
  return {
    positions, indices, owners: ["trunk", "arm." + side], coordinates, palette, rest,
    parents: new Map(palette.map((bone, i) => [bone, i ? "chest" : null])),
    ends: new Map([["leftUpperArm", [{ x: 0, y: 1.1, z: -0.18 }]],
      ["rightUpperArm", [{ x: 0, y: 1.1, z: 0.18 }]]]),
    held: new Map(), given: new Map(), helpers: [], plates: new Int32Array(8).fill(-1),
    holds: [{ bone: "chest", toward: null, height: 0.12 }, { bone: side + "UpperArm", toward: null, height: 0.12 }],
  };
}

function shoulders(): IWeighAuthoredSkinRowsInput {
  const left = armpit("left");
  const right = armpit("right");
  const n: number = left.plates.length;
  return {
    ...left,
    positions: [...Array.from(left.positions), ...Array.from(right.positions)],
    coordinates: [
      ...Array.from(left.coordinates),
      ...Array.from(right.coordinates, (x, i) => i % 3 === 0 && x === 1 ? 2 : x),
    ],
    indices: [...Array.from(left.indices), ...Array.from(right.indices, (v) => v + n).reverse()],
    owners: ["trunk", "arm.left", "arm.right"],
    holds: [...left.holds!, right.holds![1]!],
    plates: new Int32Array(2 * n).fill(-1),
    partners: Int32Array.from({ length: 2 * n }, (_, v) => (v + n) % (2 * n)),
  };
}

test.each(["left", "right"] as const)("a hold on the %s shoulder changes only its own seam", (side) => {
  const input = shoulders();
  const first = bind(input);
  const start: number = side === "left" ? 0 : 8;
  const edited = { ...input, held: new Map([[start + 7, 0]]) };
  const independent = bind({ ...edited, partners: undefined });
  const row = (weights: readonly number[], v: number) => weights.slice(8 * v, 8 * (v + 1));
  assert.notDeepEqual(row(independent.weights, start + 6), row(first.weights, start + 6));
  assert.deepEqual(row(independent.weights, 14 - start), row(first.weights, 14 - start));
  assert.deepEqual(bind(edited), independent);
  assert.deepEqual(bind(input), first);
});

test("a one-sided chest branch changes the initial weights even with paired joint centres", () => {
  const input = { ...shoulders(), indices: [] };
  const branch = [input.rest[0]!.worldPosition, { x: 0.02, y: 1.32, z: 0.15 }] as const;
  const edited = { ...input, branches: new Map([["chest", [branch]]]) };
  const direct = bind({ ...edited, partners: undefined });
  const first = bind(input);
  assert.notDeepEqual(direct.weights.slice(8 * 12, 8 * 13), first.weights.slice(8 * 12, 8 * 13));
  assert.deepEqual(bind(edited), direct);
  assert.deepEqual(bind(input), first);
});

test.each(["left", "right"] as const)("the %s axilla blends above the holds and isolates the hanging arm below", (side) => {
  const input = armpit(side);
  const arm = side === "left" ? 1 : 2;
  const result = bind(input);
  const share = (v: number, slot: number): number => {
    let total = 0;
    for (let k = 8 * v; k < 8 * v + 8; ++k)
      if (result.boneIndices[k] === slot) total += result.weights[k]!;
    return total;
  };
  assert.equal(share(0, 0), 1);
  assert.equal(share(1, arm), 1);
  for (let v = 0; v < 8; ++v) {
    assert.equal(share(v, 3 - arm), 0);
    assert.ok(Math.abs(share(v, arm) + share(v, 0) - 1) < 1e-6);
    if (v >= 6) assert.ok(share(v, arm) > 0 && share(v, 0) > 0);
  }
  const holds = input.holds!.map((hold) => ({ ...hold, height: 0.04 }));
  assert.notDeepEqual(bind({ ...input, holds }).weights, result.weights);
  assert.deepEqual(bind(input), result);
});
