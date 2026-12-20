import { AutoMovieGeometryViewAxis, AutoMovieGeometryViewSection } from "@automovie/geometry";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanConicSection } from "../../generation/body/surface/AutoMovieHumanConicSection";
import type { IHumanConstructionClusterCache } from "./IHumanConstructionClusterCache";
import { createHumanConstructionClusterCache } from "./createHumanConstructionClusterCache";

function makeSyntheticFamily(
  name: string,
  radius: number,
  native?: IAutoMovieHumanConicLoft.IFamily["native"],
): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 10, 20];
  const values: number[][] = [
    [radius, radius, radius],
    [0, 0, 0],
    [0, 0, 0],
    [radius, radius, radius],
    [-radius, -radius, -radius],
    [0, 0, 0],
    [0, 0, 0],
    [-radius, -radius, -radius],
    [0.42, 0.42, 0.42],
    [0.42, 0.42, 0.42],
    [0.42, 0.42, 0.42],
    [0.42, 0.42, 0.42],
  ];
  return {
    name,
    centres: [
      [0, 0, 0],
      [0, 20, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values,
    ...(native === undefined ? {} : { native }),
  };
}

function makeSyntheticPart(name: string): IAutoMovieViewPart {
  const stations: number[] = [0, 10, 20];
  const outline: IAutoMovieViewPart.IOutline = {
    knots: stations.map(
      (station: number, idx: number): IAutoMovieViewPart.IKnot => ({
        site: `${name}.${idx}`,
        station,
        value: 5,
      }),
    ),
  };
  const negOutline: IAutoMovieViewPart.IOutline = {
    knots: stations.map(
      (station: number, idx: number): IAutoMovieViewPart.IKnot => ({
        site: `${name}.neg.${idx}`,
        station,
        value: -5,
      }),
    ),
  };
  return {
    name,
    axis: AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 0, 1]),
    stations,
    front: { positive: outline, negative: negOutline },
    side: { positive: outline, negative: negOutline },
    fullness: {
      kind: "shoulder",
      shoulder: {
        knots: [
          { site: `${name}.s0`, station: 0, value: AutoMovieGeometryViewSection.ELLIPSE },
          { site: `${name}.s1`, station: 20, value: AutoMovieGeometryViewSection.ELLIPSE },
        ],
      },
    },
    order: 8,
    samples: 16,
  };
}

function makeLeafEntry(name: string): IHumanConstructionClusterCache.ILeafEntry {
  return {
    part: makeSyntheticPart(name),
    loft: null,
    stationsIn: 3,
    stationsSwept: 3,
    stationsDomed: 3,
    stationsOut: 3,
    reusedProbePart: false,
    reusedProbeLoft: false,
  };
}

function makePortNode(
  name: string,
  host: IAutoMovieConstructionNode,
  partName: string,
): IAutoMovieConstructionPort {
  return {
    type: "port",
    name,
    host,
    hostFace: "trunk",
    part: { type: "source", name: partName, source: partName },
    partFace: partName,
    band: `band.${name}`,
    loop: {
      centre: { station: 0.1, phase: 0.25 },
      semi: { stationMetres: 0.01, phaseRadians: 0.2 },
      sense: 1,
      shape: [1, 1.1, 0.9, 1],
      bend: [0, 0.05, 0, -0.05],
    },
    partEnd: "bottom",
    rail: 0.002,
    count: 8,
    rows: 2,
    rails: [0.002, 0.003, 0.004, 0.005],
    collar: [0.1, 0.2, 0.3],
    profiles: [
      {
        knots: [
          [0.25, 0.001],
          [0.75, 0.002],
        ],
        transition: 0.2,
        start: 0,
        end: Math.PI,
      },
    ],
  };
}

describe("createHumanConstructionClusterCache", (): void => {
  test("computes lossless canonical keys distinguishing signed zero, non-finite numbers, and opaque native refs", (): void => {
    const cache: IHumanConstructionClusterCache =
      createHumanConstructionClusterCache();

    // Exact IEEE 754 special values never collide.
    assert.notStrictEqual(cache.keyOf(0), cache.keyOf(-0));
    assert.notStrictEqual(cache.keyOf(Infinity), cache.keyOf(-Infinity));
    assert.notStrictEqual(cache.keyOf(NaN), cache.keyOf(0));
    assert.strictEqual(cache.keyOf(NaN), cache.keyOf(NaN));

    // Plain object key order independence and undefined property omission.
    assert.strictEqual(
      cache.keyOf({ b: 2, a: 1 }),
      cache.keyOf({ a: 1, b: 2, turn: undefined }),
    );
    assert.notStrictEqual(
      cache.keyOf(new Float64Array([1, 2])),
      cache.keyOf(new Float64Array([1, -0])),
    );

    // Distinct `native` closures produce distinct keys; reusing the exact same
    // closure object reference across fresh spread shells matches.
    const nativeA: NonNullable<IAutoMovieHumanConicLoft.IFamily["native"]> = {
      name: "synthetic.native",
      evaluate: (): number => 1,
    } as unknown as NonNullable<IAutoMovieHumanConicLoft.IFamily["native"]>;
    const nativeB: NonNullable<IAutoMovieHumanConicLoft.IFamily["native"]> = {
      name: "synthetic.native",
      evaluate: (): number => 1,
    } as unknown as NonNullable<IAutoMovieHumanConicLoft.IFamily["native"]>;
    const famA1: IAutoMovieHumanConicLoft.IFamily = makeSyntheticFamily(
      "limb",
      10,
      nativeA,
    );
    const famA2: IAutoMovieHumanConicLoft.IFamily = { ...famA1 };
    const famB: IAutoMovieHumanConicLoft.IFamily = makeSyntheticFamily(
      "limb",
      10,
      nativeB,
    );
    assert.strictEqual(cache.keyOf(famA1), cache.keyOf(famA2));
    assert.notStrictEqual(cache.keyOf(famA1), cache.keyOf(famB));

    // Cyclic plain object does not stack-overflow.
    const cyclic: Record<string, unknown> = { label: "cycle" };
    cyclic.self = cyclic;
    const cyclicKey: string = cache.keyOf(cyclic);
    assert.ok(cyclicKey.includes("@cycle:"));
  });

  test("enforces bounded per-category LRU eviction, capacity 0, invalid capacities, and clear", (): void => {
    assert.throws(
      (): IHumanConstructionClusterCache =>
        createHumanConstructionClusterCache({ maxLeafEntries: -1 }),
      /non-negative integer/,
    );
    assert.throws(
      (): IHumanConstructionClusterCache =>
        createHumanConstructionClusterCache({ maxNailEntries: 1.5 }),
      /non-negative integer/,
    );

    const disabled: IHumanConstructionClusterCache =
      createHumanConstructionClusterCache({
        maxLeafEntries: 0,
        maxNailEntries: 0,
        maxRootRegisterEntries: 0,
        maxTwinEntries: 0,
        maxTrunkLoftEntries: 0,
        maxHeadCutEntries: 0,
      });
    disabled.setLeaf("k", makeLeafEntry("zero"));
    assert.strictEqual(disabled.getLeaf("k"), undefined);
    assert.strictEqual(disabled.stats().leaves, 0);

    const cache: IHumanConstructionClusterCache =
      createHumanConstructionClusterCache({ maxLeafEntries: 2 });
    const entryA: IHumanConstructionClusterCache.ILeafEntry =
      makeLeafEntry("a");
    const entryB: IHumanConstructionClusterCache.ILeafEntry =
      makeLeafEntry("b");
    const entryC: IHumanConstructionClusterCache.ILeafEntry =
      makeLeafEntry("c");

    cache.setLeaf("a", entryA);
    cache.setLeaf("b", entryB);
    // Interleaved A -> B -> A -> B touches A last, so inserting C evicts B.
    assert.strictEqual(cache.getLeaf("a"), entryA);
    assert.strictEqual(cache.getLeaf("b"), entryB);
    assert.strictEqual(cache.getLeaf("a"), entryA);
    cache.setLeaf("c", entryC);

    assert.strictEqual(cache.stats().leaves, 2);
    assert.strictEqual(cache.getLeaf("b"), undefined);
    assert.strictEqual(cache.getLeaf("a"), entryA);
    assert.strictEqual(cache.getLeaf("c"), entryC);

    cache.clear();
    assert.deepEqual(cache.stats(), {
      leaves: 0,
      nails: 0,
      rootRegisters: 0,
      twins: 0,
      trunkLofts: 0,
      mouthCuts: 0,
      eyeCuts: 0,
    });
  });

  test("isolates cached families from caller mutations while preserving opaque native refs", (): void => {
    const cache: IHumanConstructionClusterCache =
      createHumanConstructionClusterCache();
    const nativeObj: NonNullable<IAutoMovieHumanConicLoft.IFamily["native"]> = {
      name: "synthetic.native",
    } as unknown as NonNullable<IAutoMovieHumanConicLoft.IFamily["native"]>;
    const family: IAutoMovieHumanConicLoft.IFamily = makeSyntheticFamily(
      "digit",
      6,
      nativeObj,
    );

    cache.setNail("nail.k", family);
    cache.setRootRegister("reg.k", family);
    cache.setTwin("twin.k", family);

    // Mutate input after set: must not corrupt stored snapshots.
    family.values[0]![0] = 999;
    family.knots[0] = 777;

    const nailHit1: IAutoMovieHumanConicLoft.IFamily | undefined =
      cache.getNail("nail.k");
    assert.ok(nailHit1 !== undefined);
    assert.strictEqual(nailHit1.values[0]![0], 6);
    assert.strictEqual(nailHit1.knots[0], 0);
    assert.strictEqual(nailHit1.native, nativeObj);

    // Mutate returned hit: subsequent hits must remain pristine.
    nailHit1.values[0]![0] = -123;
    const nailHit2: IAutoMovieHumanConicLoft.IFamily | undefined =
      cache.getNail("nail.k");
    assert.ok(nailHit2 !== undefined);
    assert.strictEqual(nailHit2.values[0]![0], 6);

    const regHit: IAutoMovieHumanConicLoft.IFamily | undefined =
      cache.getRootRegister("reg.k");
    const twinHit: IAutoMovieHumanConicLoft.IFamily | undefined =
      cache.getTwin("twin.k");
    assert.ok(regHit !== undefined && twinHit !== undefined);
    assert.strictEqual(regHit.values[0]![0], 6);
    assert.strictEqual(twinHit.values[0]![0], 6);
  });

  test("detaches and rebinds multi-node port chains onto fresh hosts with full array and mouth isolation", (): void => {
    const cache: IHumanConstructionClusterCache =
      createHumanConstructionClusterCache({ maxHeadCutEntries: 2 });

    const hostOld: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk.old",
      source: "trunk",
    };
    const hostNew: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk.new",
      source: "trunk",
    };
    const hostThird: IAutoMovieConstructionNode = {
      type: "source",
      name: "trunk.third",
      source: "trunk",
    };

    const posPort: IAutoMovieConstructionPort = makePortNode(
      "cut.eye.pocket",
      hostOld,
      "eye.pocket",
    );
    const negPort: IAutoMovieConstructionPort = makePortNode(
      "cut.eye.pocket.mirror",
      posPort,
      "eye.pocket.mirror",
    );
    const posPart: IAutoMovieViewPart = makeSyntheticPart("eye.pocket");
    const negPart: IAutoMovieViewPart = makeSyntheticPart("eye.pocket.mirror");

    cache.setEyeCut("eye.k", negPort, hostOld, posPart, undefined, negPart, undefined);

    // Storing a chain that does not terminate at previousHost must throw.
    assert.throws(
      (): void =>
        cache.setEyeCut(
          "bad.k",
          negPort,
          hostNew,
          posPart,
          undefined,
          negPart,
          undefined,
        ),
      /does not attach to previousHost/,
    );

    const eyeHit1: IHumanConstructionClusterCache.IEyeCutHit | undefined =
      cache.getEyeCut("eye.k", hostNew);
    assert.ok(eyeHit1 !== undefined);
    const eyeOuter1: IAutoMovieConstructionNode = eyeHit1.node;
    assert.strictEqual(eyeOuter1.type, "port");
    const eyeInner1: IAutoMovieConstructionNode = eyeOuter1.host;
    assert.strictEqual(eyeInner1.type, "port");
    assert.strictEqual(eyeInner1.host, hostNew);
    assert.notStrictEqual(eyeInner1.host, hostOld);
    assert.strictEqual(eyeHit1.positivePart, posPart);
    assert.strictEqual(eyeHit1.negativePart, negPart);

    // Mutate returned arrays; subsequent hit onto hostThird must stay pristine.
    eyeOuter1.rails![0] = 42;
    eyeOuter1.loop.bend![0] = 99;
    eyeOuter1.profiles![0]!.knots[0]![1] = 77;

    const eyeHit2: IHumanConstructionClusterCache.IEyeCutHit | undefined =
      cache.getEyeCut("eye.k", hostThird);
    assert.ok(eyeHit2 !== undefined);
    const eyeOuter2: IAutoMovieConstructionNode = eyeHit2.node;
    assert.strictEqual(eyeOuter2.type, "port");
    const eyeInner2: IAutoMovieConstructionNode = eyeOuter2.host;
    assert.strictEqual(eyeInner2.type, "port");
    assert.strictEqual(eyeInner2.host, hostThird);
    assert.strictEqual(eyeOuter2.rails![0], 0.002);
    assert.strictEqual(eyeOuter2.loop.bend![0], 0);
    assert.strictEqual(eyeOuter2.profiles![0]!.knots[0]![1], 0.001);

    // Mouth cut detaches/rebinds and isolates mouth payload mutations.
    const mouthPort: IAutoMovieConstructionPort = makePortNode(
      "cut.mouth",
      hostOld,
      "mouth.sac",
    );
    const sacPart: IAutoMovieViewPart = makeSyntheticPart("mouth.sac");
    const fakeMouth: { readonly mouth: IAutoMovieHumanOralAnatomy } = {
      mouth: {
        frame: { origin: [0, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] },
      } as unknown as IAutoMovieHumanOralAnatomy,
    };
    cache.setMouthCut("mouth.k", mouthPort, hostOld, sacPart, undefined, fakeMouth);

    const mouthHit1: IHumanConstructionClusterCache.IMouthCutHit | undefined =
      cache.getMouthCut("mouth.k", hostNew);
    assert.ok(mouthHit1 !== undefined);
    const mouthNode1: IAutoMovieConstructionNode = mouthHit1.node;
    assert.strictEqual(mouthNode1.type, "port");
    assert.strictEqual(mouthNode1.host, hostNew);
    assert.strictEqual(mouthHit1.sacPart, sacPart);
    mouthNode1.collar![0] = 888;
    (mouthHit1.mouth.mouth as unknown as { frame: { origin: number[] } }).frame.origin[0] = 555;

    const mouthHit2: IHumanConstructionClusterCache.IMouthCutHit | undefined =
      cache.getMouthCut("mouth.k", hostThird);
    assert.ok(mouthHit2 !== undefined);
    const mouthNode2: IAutoMovieConstructionNode = mouthHit2.node;
    assert.strictEqual(mouthNode2.type, "port");
    assert.strictEqual(mouthNode2.host, hostThird);
    assert.strictEqual(mouthNode2.collar![0], 0.1);
    assert.strictEqual(
      (mouthHit2.mouth.mouth as unknown as { frame: { origin: number[] } }).frame.origin[0],
      0,
    );
  });
});
