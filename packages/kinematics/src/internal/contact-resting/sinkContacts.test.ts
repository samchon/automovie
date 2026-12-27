import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieFrameBody,
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieRigMaterial,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
  IAutoMovieStagingInterval,
  IAutoMovieStagingLoad,
  IAutoMovieStagingRelation,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { bearingWeights } from "../mass-leading/bearingWeights";
import { layBase } from "../root-carrying/layBase";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { holdSunk } from "./holdSunk";
import { sinkContacts } from "./sinkContacts";

/** The first statement of a case, and the bodies of the drive. */
const FIRST: number = 4;
/** A crate of 2 kg stands on a patch of 0.2 m by 0.2 m. */
const WEIGHT: number = 2 * 9.80665;
const AREA: number = 0.04;

/** Matter that a face of the same area was pressed into by 20 mm under the weight of 4 kg. */
const SOFT: IAutoMovieRigMaterial.IPressed = { area: AREA, rows: [{ force: 2 * WEIGHT, depth: 0.02 }], greatest: 0.05 };

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}

/** The crate stands on the cart, whose deck is soft. */
function drive(rest: Partial<IAutoMovieStagingRelation> = {}, change: (rig: IAutoMovieRig) => IAutoMovieRig = (rig) => rig): IAutoMovieStaging {
  const stage: IAutoMovieStaging = createDrive([
    { ...meetAt("stands", spanOf(atMoment("begin"), atMoment("end")), onBody("cart", "top"), onBody("crate", "under")), ...rest },
  ]);
  return {
    ...stage,
    bodies: stage.bodies.map((body) => {
      assert.ok(body.rig.type === "rig");
      if (body.id !== "cart") return { ...body, rig: change(body.rig) };
      const rig: IAutoMovieRig = { ...body.rig, materials: [{ id: "surface", friction: 0.6, pressed: SOFT }] };
      return { ...body, rig: change(rig) };
    }),
  };
}

/** How deep the crate goes in, and what is told. */
function sink(staging: IAutoMovieStaging): ISink {
  return withTimed(staging, (timed: ITimed): ISink => {
    const told: IPasses.IFinding[] = [];
    const heard: ITimed = { ...timed, passes: { ...timed.passes, tell: (finding: IPasses.IFinding) => told.push(finding) } };
    const sunk: ReadonlyMap<string, number> = sinkContacts(heard, valueOf(layBase(timed)).pieces, new Map());
    const { statement } = holdSunk(timed, sunk).staging.statements[FIRST]!;
    assert.ok(statement.type === "relation");
    return { depths: [...sunk.values()], told: told.map(({ kind }) => kind), y: statement.hold?.y };
  });
}

interface ISink {
  readonly depths: number[];
  readonly told: IPasses.IFinding["kind"][];
  readonly y: AutoMovieResolvedNumbers<IAutoMovieDirections>["y"];
}

interface IPatch {
  readonly id: string;
  readonly frame: IAutoMovieRigidTransform;
  readonly patch: Pick<IAutoMovieVector3, "x" | "z">;
}

interface IPressure {
  readonly depths: number[];
  readonly kinds: IPasses.IFinding["kind"][];
  readonly values: IPasses.IFinding["value"][];
}

describe("A contact with matter that gives way", (): void => {
  const exact: number = 1e-9;
  test("the same two patches press equally when the bearer is named second", (): void => {
    const interval: IAutoMovieStagingInterval = spanOf(atMoment("begin"), atMoment("end"));
    const direct: IAutoMovieStagingRelation = meetAt("touches", interval, onBody("cart", "top"), onBody("crate", "under"));
    const reverse: IAutoMovieStagingRelation = meetAt("touches", interval, onBody("crate", "under"), onBody("cart", "top"));
    const imposed: IAutoMovieStagingLoad = { type: "force" as const, normal: 2 * WEIGHT };
    const given: ISink = sink(drive({ ...direct, load: imposed }));
    const gravity: ISink = sink(drive(direct));
    assert.deepEqual(sink(drive({ ...reverse, load: imposed })), given);
    near(given.depths[0]!, 0.02, exact, "stated pressure");
    near(gravity.depths[0]!, 0.01, exact, "weight on the same patch");
    assert.deepEqual(sink(drive(reverse)), gravity);
  });

  test("goes in as deep as the rows say under the weight on it, and is held there", (): void => {
    const { depths, told, y } = sink(drive());
    near(depths[0]!, 0.01, exact, "half the load of the row");
    assert.deepEqual([depths.length, told], [1, []]);
    assert.ok(y?.type === "held" && typeof y.value === "number");
    near(y.value, -0.01, exact, "the crate below the deck");
  });

  test("goes in by a stated force, and not at all where the author holds the normal", (): void => {
    near(sink(drive({ load: { type: "force", normal: 2 * WEIGHT } })).depths[0]!, 0.02, exact, "the load of the row");
    assert.deepEqual(sink(drive({ hold: { y: { type: "held", value: 0 } } })).depths, []);
  });

  test("a load without a mass or an area is told, and nothing goes in", (): void => {
    const light: ISink = sink(drive({}, (rig) => (rig.id === "crate" ? { ...rig, links: rig.links.map((link) => ({ ...link, mass: null })) } : rig)));
    assert.deepEqual([light.depths, light.told], [[], ["uncalculated"]]);
    const sharp: ISink = sink(drive({}, (rig) => ({ ...rig, sites: (rig.sites ?? []).map((site) => ({ ...site, surface: { type: "point" as const } })) })));
    assert.deepEqual([sharp.depths, sharp.told], [[], ["uncalculated"]]);
  });
});

describe("What relations bear of the bodies above them", (): void => {
  const always: IAutoMovieStagingInterval = spanOf(atMoment("begin"), atMoment("end"));

  test("a body that stands on two of them divides its weight, and one on top of it goes with it", (): void => {
    // The crate stands on two fixed things, once by a stated share.
    const read = (share?: number) =>
      withTimed(createDrive([
        { ...meetAt("first", always, onBody("cart", "top"), onBody("crate", "under")), ...(share === undefined ? {} : { load: { type: "share", share } }) },
        meetAt("second", always, onBody("crate"), onBody("box")),
      ]), ({ staging }) => bearingWeights(staging, [FIRST, FIRST + 1]).map(({ bearer, weight }) => [bearer, weight! / WEIGHT]));
    for (const [share, want] of [[undefined, 0.5], [0.8, 0.8]] as const) {
      const [first, second, ...others] = read(share);
      assert.deepEqual([first![0], second![0], others], [0, 1, []]);
      near(first![1]!, want, 1e-12, "the first share");
      near(second![1]!, 1 - want, 1e-12, "the second share");
    }
  });

  test("a weight that is unknown is no number", (): void => {
    withTimed(drive({}, (rig) => (rig.id === "crate" ? { ...rig, links: rig.links.map((link) => ({ ...link, mass: null })) } : rig)), ({ staging }) => {
      assert.deepEqual(bearingWeights(staging, [FIRST]).map(({ weight }) => weight), [null]);
    });
  });
});

describe("The pressure on four patches with a common load", (): void => {
  for (const reverse of [false, true])
    test.each(["level", "wall", "narrow", "imposed"] as const)(
      `uses the normal of a %s contact in ${reverse ? "reversed" : "declared"} order`,
      (kind: "level" | "wall" | "narrow" | "imposed"): void => {
        const wall: boolean = kind === "wall" || kind === "imposed";
        const small: boolean = kind === "narrow";
        const places: IAutoMovieVector3[] = [-1, 1].flatMap((x: number): IAutoMovieVector3[] => [-1, 1].map((z: number): IAutoMovieVector3 => ({
          x: 0.3 * x, y: 0, z: 0.3 * z,
        })));
        const rotation: IAutoMovieQuaternion = wall ? turnBy("x", -90) : TRIAL_ORIGIN.rotation;
        const block: IAutoMovieRig = createBlockRig({
          id: "block", mass: 2, half: { x: 0.5, y: 0.1, z: 0.5 },
          sites: places.map(({ x, z }: IAutoMovieVector3, index: number): IPatch => ({
            id: "patch" + index,
            frame: { position: { x, y: -0.1, z }, rotation: turnBy("z", 180) },
            patch: small && index < 2 ? { x: 0.025, z: 0.025 } : { x: 0.1, z: 0.1 },
          })),
        });
        const staging: IAutoMovieStaging = {
          ...TRIAL_SETTING, id: "bear", end: atMoment("end"),
          bodies: [placeBody("block", {
            ...block,
            materials: [{ id: "surface", friction: 0.6, pressed: SOFT }],
          }, { place: { rotation, position: wall ? { x: 0, y: 0, z: -0.1 } : { x: 0, y: 0.1, z: 0 } } })],
          statements: [
            momentAt("begin", 0), momentAt("end", 2),
            ...places.map((position: IAutoMovieVector3, index: number): IAutoMovieStagingRelation => {
              const base: IAutoMovieFrameReference = offsetFrom(TRIAL_WORLD, wall ? { x: position.x, y: position.z, z: 0 } : position, rotation);
              const site: IAutoMovieFrameBody = onBody("block", "patch" + index);
              return {
                ...meetAt("touch" + index, spanOf(atMoment("begin")), reverse ? site : base, reverse ? base : site),
                ...(kind === "imposed" ? { load: { type: "force", normal: WEIGHT / 4 } } : {}),
              };
            }),
          ],
        };
        const actual: IPressure = withTimed(staging, (timed: ITimed): IPressure => {
          const told: IPasses.IFinding[] = [];
          const heard: ITimed = {
            ...timed, passes: { ...timed.passes, tell: (finding: IPasses.IFinding): void => { told.push(finding); } },
          };
          const sunk: ReadonlyMap<string, number> = sinkContacts(heard, valueOf(layBase(timed)).pieces, new Map());
          const depths: number[] = holdSunk(timed, sunk).staging.statements.slice(2).map(({ statement }: IAutoMovieResolvedStatement): number => {
            assert.equal(statement.type, "relation");
            const y: AutoMovieResolvedNumbers<IAutoMovieDirections>["y"] = statement.hold?.y;
            return y?.type === "held" && typeof y.value === "number" ? -y.value : 0;
          });
          return {
            depths,
            kinds: told.map(({ kind }: IPasses.IFinding): IPasses.IFinding["kind"] => kind),
            values: told.map(({ value }: IPasses.IFinding): IPasses.IFinding["value"] => value),
          };
        });
        // A quarter of the weight is 1/8 of the measured load. A sixteenth of
        // the area doubles the measured pressure on precisely two patches.
        const ordinary: number = kind === "wall" ? 0 : 0.02 / 8;
        const wanted: number[] = small ? [0.04, 0.04, ordinary, ordinary] : places.map((): number => ordinary);
        const evidence: string = JSON.stringify({ kind, reverse, actual, wanted });
        assert.equal(actual.depths.length, 4, evidence);
        for (const [index, depth] of actual.depths.entries()) near(depth, wanted[index]!, 1e-12, evidence);
        assert.deepEqual(actual.kinds, small ? ["range", "range"] : [], evidence);
        for (const value of actual.values) {
          assert.ok(Array.isArray(value), evidence);
          near(value[0], 4 * WEIGHT / AREA, 1e-9, evidence);
          near(value[1], 2 * WEIGHT / AREA, 1e-9, evidence);
        }
      },
    );
});

describe("A support normal and the remaining share of weight", (): void => {
  const always: IAutoMovieStagingInterval = spanOf(atMoment("begin"), atMoment("end"));
  test.each(["translated", "flipped", "ceiling", "rolled"] as const)(
    "a %s site uses the outward normal of its patch in either order",
    (kind: "translated" | "flipped" | "ceiling" | "rolled"): void => {
      const patch: IAutoMovieFrameBody = onBody("cart", "top");
      const under: IAutoMovieFrameBody = onBody("crate", "under");
      const position: IAutoMovieVector3 = { x: 0.01, y: 0, z: 0 };
      const flip: IAutoMovieQuaternion = turnBy("z", 180);
      const base: IAutoMovieFrameReference = kind === "translated" ? offsetFrom(patch, position) : kind === "flipped"
        ? offsetFrom(patch, TRIAL_ORIGIN.position, flip)
        : patch;
      const load: IAutoMovieFrameReference = kind === "translated" ? offsetFrom(under, { ...position, x: -position.x }) : kind === "flipped"
        ? offsetFrom(under, TRIAL_ORIGIN.position, flip)
        : under;
      const actual: ISink[] = [false, true].map((reverse: boolean): ISink => {
        const stage: IAutoMovieStaging = drive(meetAt("rests", always, reverse ? load : base, reverse ? base : load));
        const roll: boolean = kind === "rolled";
        const ceiling: boolean = kind === "ceiling";
        // Rotate both bodies about Z. Gravity follows the quarter turn, but
        // remains downward when the patch is above the load.
        const rotation: IAutoMovieQuaternion = roll ? turnBy("z", 90) : ceiling ? flip : TRIAL_ORIGIN.rotation;
        return sink({
          ...stage,
          gravity: roll ? { x: 9.80665, y: 0, z: 0 } : stage.gravity,
          statements: stage.statements.map((one: IAutoMovieStagingStatement): IAutoMovieStagingStatement => one.type === "path" ? momentAt("pause", 1) : one),
          bodies: stage.bodies.map((body: IAutoMovieStagingBody, index: number): IAutoMovieStagingBody => ({
            ...body, start: { in: TRIAL_WORLD, place: {
              rotation, position: index === 1 ? { x: roll ? -0.2 : 0, y: roll ? 0 : ceiling ? -0.2 : 0.2, z: 0 } : TRIAL_ORIGIN.position,
            } },
          })),
        });
      });
      const evidence: string = JSON.stringify({ kind, actual });
      for (const one of actual) {
        assert.deepEqual(one.told, [], evidence);
        near(one.depths[0] ?? 0, kind === "ceiling" ? 0 : 0.01, 1e-12, evidence);
      }
    },
  );

  test.each(["alone", "wall", "equal", "quarter", "force"] as const)(
    "the remaining load on a level patch is conserved with a %s neighbour",
    (kind: "alone" | "wall" | "equal" | "quarter" | "force"): void => {
      const down: IAutoMovieQuaternion = turnBy("z", 180);
      const wall: boolean = kind === "wall";
      const soft: IAutoMovieRig = createBlockRig({
        id: "block", mass: 2, half: { x: 0.1, y: 0.1, z: 0.1 },
        sites: [
          { id: "under", frame: { rotation: down, position: { x: 0, y: -0.1, z: 0 } }, patch: { x: 0.1, z: 0.1 } },
          { id: "side", frame: { rotation: turnBy("x", 90), position: { x: 0, y: 0, z: 0.1 } }, patch: { x: 0.1, z: 0.1 } },
        ],
      });
      const ground: IAutoMovieStagingRelation = meetAt("first", always, TRIAL_WORLD, onBody("block", "under"));
      const other: IAutoMovieStagingRelation = meetAt("next", always,
        wall ? offsetFrom(TRIAL_WORLD, { x: 0, y: 0.1, z: 0.1 }, turnBy("x", -90)) : TRIAL_WORLD,
        onBody("block", wall ? "side" : "under"),
      );
      const second: IAutoMovieStagingRelation = {
        ...other,
        ...(kind === "force" ? { load: { type: "force", normal: WEIGHT / 4 } as const }
          : kind === "quarter" ? { load: { type: "share", share: 0.25 } as const } : {}),
      };
      const actual: number[][] = [false, true].map((reverse: boolean): number[] => withTimed({
        ...TRIAL_SETTING, id: "load", end: atMoment("end"),
        bodies: [placeBody("block", { ...soft, materials: [{ id: "surface", friction: 0, pressed: SOFT }] },
          { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0 } } })],
        statements: [
          momentAt("begin", 0), momentAt("end", 2),
          ...(kind === "alone" ? [ground] : reverse ? [second, ground] : [ground, second]),
        ],
      }, (timed: ITimed): number[] => {
        const sunk: ReadonlyMap<string, number> = sinkContacts(timed, valueOf(layBase(timed)).pieces, new Map());
        const depths: number[] = holdSunk(timed, sunk).staging.statements.slice(2).map(({ statement }: IAutoMovieResolvedStatement): number => {
          assert.equal(statement.type, "relation");
          const y: AutoMovieResolvedNumbers<IAutoMovieDirections>["y"] = statement.hold?.y;
          return y?.type === "held" && typeof y.value === "number" ? -y.value : 0;
        });
        return reverse ? depths.reverse() : depths;
      }));
      const rest: number = kind === "alone" || wall ? 1 : kind === "equal" ? 0.5 : 0.75;
      for (const depths of actual) {
        const evidence: string = JSON.stringify({ kind, actual });
        near(depths[0]!, rest * 0.01, 1e-12, evidence);
        near(depths[1] ?? 0, (1 - rest) * 0.01, 1e-12, evidence);
      }
    },
  );
});

test("the remaining patch takes the whole weight after release and reports the pressure in pascals", (): void => {
  const limit: number = 46685.45;
  const area: number = 1 / 256;
  const pressed: IAutoMovieRigMaterial.IPressed = {
    area, rows: [{ force: limit * area, depth: 0.001 }], greatest: 0.01,
  };
  for (const pressure of [limit - 1, 57247.853, 81249.01])
    for (const reverse of [false, true]) {
      const block = createBlockRig({
        id: "block", mass: pressure * area / 9.80665, half: { x: 0.2, y: 0.1, z: 0.2 },
        sites: [-1, 1].map((x) => ({
          id: x < 0 ? "left" : "right",
          frame: { position: { x: x / 8, y: -0.1, z: 0 }, rotation: turnBy("z", 180) },
          patch: { x: 1 / 32, z: 1 / 32 },
        })),
      });
      const pad = createBlockRig({
        id: "pad", mass: null, half: { x: 0.25, y: 0.1, z: 0.25 },
        sites: [-1, 1].map((x) => ({
          id: x < 0 ? "left" : "right",
          frame: { position: { x: x / 8, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
          patch: { x: 1 / 16, z: 1 / 16 },
        })),
      });
      const stage: IAutoMovieStaging = {
        ...TRIAL_SETTING, id: "release", end: atMoment("end"),
        bodies: [
          placeBody("pad", pad, {}, true),
          placeBody("block", { ...block, materials: [{ id: "surface", friction: 0.6, pressed }] },
            { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.2, z: 0 } } }),
        ],
        statements: [
          momentAt("begin", 0), momentAt("lift", 1), momentAt("end", 2),
          ...["left", "right"].map((id) => {
            const a = onBody("pad", id);
            const b = onBody("block", id);
            return meetAt(id, spanOf(atMoment("begin"), atMoment(id === "left" ? "lift" : "end")),
              reverse ? b : a, reverse ? a : b);
          }),
        ],
      };
      withTimed(stage, (timed) => {
        const told: IPasses.IFinding[] = [];
        const heard = { ...timed, passes: { ...timed.passes, tell: (one: IPasses.IFinding) => { told.push(one); } } };
        const depths = [...sinkContacts(heard, valueOf(layBase(timed)).pieces, new Map()).values()];
        assert.equal(depths.length, 2);
        near(depths[0]!, 0.001 * pressure / (2 * limit), 1e-12, "two contacts");
        near(depths[1]!, 0.001 * pressure / limit, 1e-12, "one contact");
        assert.deepEqual(told.map(({ kind }) => kind), pressure > limit ? ["range"] : []);
        for (const { value } of told) {
          assert.ok(Array.isArray(value));
          near(value[0], pressure, 1e-8, "applied pressure");
          near(value[1], limit, 1e-8, "measured pressure");
        }
      });
    }
});
