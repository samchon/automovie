import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { standCurve } from "../curve-writing/standCurve";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { weighTargets } from "../target-solving/weighTargets";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { layWays } from "../way-playing/layWays";
import { askLed } from "./askLed";
import { findMassGroups } from "./findMassGroups";
import { massAt } from "./massAt";
import { placeByContacts } from "./placeByContacts";
import { supportFlights } from "./supportFlights";
import { wishMass } from "./wishMass";

const POST: number = 1;

describe("How explicit mass wishes combine with solved target poses", (): void => {
  test("a terminal speed accompanies the stated direction in rotated axes", (): void => {
    const hold: IAutoMovieDirections = { x: { type: "open" }, y: { type: "open" }, z: { type: "held", value: 0 } };
    for (const yaw of [0, 90]) {
      const wishes: readonly AutoMovieKinematicsMassMovement.IWish[] = collectWishes(hold, yaw, 0, true, 0.3);
      assert.equal(wishes.length, 1);
      assert.equal(wishes[0]!.second, 1);
      const { along }: AutoMovieKinematicsMassMovement.IWish = wishes[0]!;
      assert.equal(along.length, 1);
      const axis: AutoMovieKinematicsMassMovement.IAlong = along[0]!;
      near(yaw ? axis.direction.x : axis.direction.z, 1, 1e-12, "direction");
      assert.ok("rate" in axis && typeof axis.rate === "number", JSON.stringify(axis));
      near(axis.rate, 0.3, 1e-12, "speed along the moving direction");
    }
  });

  test("attributes a root-goal target wish to the root goal instead of a co-occurring unranked foot contact", (): void => {
    const rootGoal: IAutoMovieStagingStatement = {
      type: "goal",
      id: "rootReturn",
      when: { type: "moment", at: atMoment("end") },
      aim: { type: "frame", in: onBody("ground", "floor"), frame: onBody("post") },
    };
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "root-attribution",
      end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("post", createPostRig(), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        meetAt("stands", spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("post", "sole")),
        rootGoal,
      ],
    };
    withTimed(staging, (timed) => {
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
      const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
      const group = valueOf(findMassGroups(
        timed,
        first.pieces,
        step,
        [{ body: POST, interval: { start: 0, end: 1 }, isLed: true }],
        first.outside,
      )).groups.find(
        ({ body }) => body === POST,
      )!;
      const pose: IAutoMovieResolvedPose = {
        bodies: [
          { body: 0, root: TRIAL_ORIGIN, values: new Float64Array(), velocity: null, rates: null },
          { body: POST, root: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: Float64Array.of(0), velocity: null, rates: null },
        ],
      };
      const standIndex: number = timed.staging.statements.findIndex(({ statement }) => statement.type === "relation");
      const goalIndex: number = timed.staging.statements.findIndex(({ statement }) => statement.type === "goal");
      assert.ok(standIndex >= 0 && goalIndex > standIndex);
      const laid = [{ body: POST, root: true, coordinates: Int32Array.of(0) }] as const;
      const target: IPosedTarget = {
        second: 1,
        statements: [standIndex, goalIndex],
        open: laid,
        roots: [POST],
        laid,
        knot: { second: 1, pose, asked: [], parts: [] },
        near: pose,
        starts: () => "rest",
      };
      const wishes = valueOf(wishMass(timed, first.pieces, group, [target]));
      assert.equal(wishes.length, 1);
      assert.equal(wishes[0]!.statement, goalIndex, "root goal must own the mass wish rather than an unranked foot relation");
    });
  });

  test.each([[-0.03, false], [0.05, false], [0.04, true]] as const)("a final balance interval keeps the solved root at %s m over unchanged contacts (partial %s)", (z, partial) => {
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "standing", end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("post", createPostRig(), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
        placeBody("other", createPostRig(), { place: { position: { x: 2, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("middle", 0.5), momentAt("end", 1),
        meetAt("stands", spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("post", "sole")),
        {
          type: "goal", id: "placed", when: { type: "moment", at: atMoment("middle") },
          aim: {
            type: "frame", in: offsetFrom(onBody("ground", "floor"), { x: 0, y: 0.1, z }), frame: onBody("post"),
            ...(partial && { hold: { x: { type: "open" as const }, y: { type: "open" as const } } }),
          },
        },
        {
          type: "goal", id: "balanced", when: spanOf(atMoment("middle")),
          aim: { type: "measure", measure: { type: "support", bodies: ["post"] }, within: { least: 0 } },
        },
        {
          type: "goal", id: "elsewhere", when: { type: "moment", at: atMoment("end") },
          aim: { type: "frame", in: offsetFrom(onBody("ground", "floor"), { x: 2, y: 0.1, z: 0 }), frame: onBody("other") },
        },
      ],
    };
    withTimed(staging, (timed) => {
      const step = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
      const first = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
      const group = valueOf(findMassGroups(
        timed, first.pieces, step, [{ body: POST, interval: { start: 0, end: 1 }, isLed: true }], first.outside,
      )).groups.find(({ body }) => body === POST)!;
      const target = (second: number, at: number, statements: number[]): IPosedTarget => {
        const pose: IAutoMovieResolvedPose = {
          bodies: [
            { body: 0, root: TRIAL_ORIGIN, values: new Float64Array(), velocity: null, rates: null },
            { body: POST, root: { ...TRIAL_ORIGIN, position: { x: partial && second === 0.5 ? 0.02 : 0, y: 0.1, z: at } }, values: Float64Array.of(0), velocity: null, rates: null },
          ],
        };
        const laid = [{ body: POST, root: true, coordinates: Int32Array.of(0) }];
        return { second, statements, open: laid, roots: [POST], laid, knot: { second, pose, asked: [], parts: [] }, near: pose, starts: () => "rest" };
      };
      const begin = target(0.5, z, [4, 5]);
      const end = target(1, 0, [3, 5]);
      const finish = (targets: IPosedTarget[]) =>
        valueOf(wishMass(timed, first.pieces, group, targets)).find((one) => one.second === 1)!.along[2]!.place;
      const unplaced = finish([end]);
      near(finish([end, begin]) - unplaced, z, 1e-10, "settled root");
      near(finish([begin, target(1, 0, [3, 5, 6])]) - unplaced, z, 1e-10, "an unrelated simultaneous goal");
      const interval = { start: 0, end: 1 };
      const corrected: IAutoMovieResolvedPieces = {
        body: POST, holder: -1, interval,
        place: standCurve("place", [0, 0.1, 0], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [null], still: Float64Array.of(30),
      };
      const phase = group.phases.at(-1)!;
      const split = { ...group, phases: [
        ...group.phases.slice(0, -1),
        { ...phase, interval: { ...phase.interval, end: 0.75 } },
        { ...phase, interval: { start: 0.75, end: 1 } },
      ] };
      const terminal = valueOf(wishMass(
        timed, [corrected, ...first.pieces.filter((part) => part.body !== POST)],
        split, [begin, end], undefined, [corrected],
      )).find((one) => one.second === 1)!.along;
      // A 1 kg foot turns its centre through 30 degrees at radius 0.05 m.
      near(terminal[2]!.place, z - 0.05 * 0.5 / 10, 1e-10, "terminal arm after the contact correction");
      near(terminal[0]!.place, 0, 1e-10, "an open axis does not inherit the earlier pose");
      const close = z + staging.tolerance.distance * 0.9;
      const settled = target(1, close, [3, 5]);
      near(finish([begin, settled]), finish([settled]), 1e-10, "the last pose already agrees within tolerance");
      near(finish([begin, target(1, 0, [3, 4, 5])]), unplaced, 1e-10, "a new root request wins");
      near(finish([begin, target(1, 0, [3])]), unplaced, 1e-10, "a contact alone");
    });
  });

  test("a stated start outside its support uses the moving load before a flight", (): void => {
    for (const z of [-0.25, 0, 0.25]) {
      const floor = offsetFrom(onBody("ground", "floor"), { x: 0, y: 0, z });
      const sole = onBody("post", "sole");
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING, id: "launch", end: atMoment("end"),
        bodies: [
          placeGround(),
          placeBody("post", createPostRig(z), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
        ],
        statements: [
          momentAt("begin", 0), momentAt("off", 0.3), momentAt("on", 0.7), momentAt("end", 1),
          meetAt("before", spanOf(atMoment("begin"), atMoment("off")), floor, sole),
          meetAt("after", spanOf(atMoment("on")), floor, sole),
        ],
      };
      withTimed(staging, (timed) => {
        const step = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
        const first = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
        const places = valueOf(weighTargets(timed, first, step, [0, 0.3, 0.7]));
        const start = places.get(0)!.filter(({ bodies }) => bodies.includes(POST));
        if (z === 0) {
          assert.ok(start.some(({ edges }) => edges.length > 0));
          assert.ok(start.every(({ velocity }) => velocity === null));
        } else {
          const moving = start.find(({ velocity }) => velocity !== null);
          assert.ok(moving);
          near(moving.centre[2]!, 0, TRIAL_SETTING.tolerance.distance, "initial centre");
        }
      });
    }
  });

  test("poses hear nothing of a preview that falls, because they are what brings the new contact under the mass", (): void => {
    const rig = createPostRig();
    const sole = rig.sites![0]!;
    const movedOver = (z: number): { readonly told: number; readonly moved: number } => withTimed({
      ...TRIAL_SETTING, id: "changes-over", end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("post", {
          ...rig,
          sites: [sole, { ...sole, id: "next", on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.1, z }, rotation: turnBy("x", 180) } } }],
        }, { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("over", 0.3), momentAt("end", 1),
        meetAt("before", spanOf(atMoment("begin"), atMoment("over")), onBody("ground", "floor"), onBody("post", "sole")),
        meetAt("after", spanOf(atMoment("over")), offsetFrom(onBody("ground", "floor"), { x: 0, y: 0, z }), onBody("post", "next")),
      ],
    }, (timed) => {
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
      const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
      let moved = 0;
      const places = valueOf(weighTargets(timed, first, step, [0.3], (changed) => { moved += changed.size; }));
      return { told: places.get(0.3)!.filter(({ bodies }) => bodies.includes(POST)).length, moved };
    });
    const borne = movedOver(0.05);
    assert.equal(borne.moved, 1);
    assert.ok(borne.told > 0, "a contact under the mass bears it");
    assert.deepEqual(movedOver(0.6), { told: 0, moved: 0 }, "a contact 0.6 m aside does not");
  });

  for (const rise of [0, 0.08]) {
    test(`an articulated end in flight keeps the mass arc between supports with a rise of ${rise} m`, (): void => {
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING, id: "free-end", end: atMoment("end"),
        bodies: [
          placeGround(),
          placeBody("post", createPostRig(), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
        ],
        statements: [
          momentAt("begin", 0), momentAt("off", 0.3), momentAt("middle", 0.5), momentAt("on", 0.7), momentAt("end", 1),
          meetAt("before", spanOf(atMoment("begin"), atMoment("off")), onBody("ground", "floor"), onBody("post", "sole")),
          meetAt(
            "after", spanOf(atMoment("on")),
            rise ? offsetFrom(onBody("ground", "floor"), TRIAL_ORIGIN.position, turnBy("y", 35)) : onBody("ground", "floor"),
            onBody("post", "sole"),
            rise ? { hold: { x: { type: "open" }, y: { type: "held", value: rise }, z: { type: "open" } } } : {},
          ),
          {
            type: "goal", id: "reach", when: { type: "moment", at: atMoment("middle") },
            aim: { type: "frame", in: offsetFrom(onBody("ground", "floor"), { x: 0, y: 0.2, z: 0 }), frame: onBody("post", "sole") },
          },
        ],
      };
      withTimed(staging, (timed) => {
        const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
        const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
        const group = valueOf(findMassGroups(timed, first.pieces, step, askLed(timed, step), first.outside)).groups.find(
          ({ body }) => body === POST,
        )!;
        const pose: IAutoMovieResolvedPose = {
          bodies: [{ body: POST, root: { position: { x: 0, y: 0.3, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: Float64Array.of(0), velocity: null, rates: null }],
        };
        const laid = [{ body: POST, root: true, coordinates: Int32Array.of(0) }];
        const target: IPosedTarget = {
          second: 0.5, statements: [timed.staging.statements.findIndex(({ statement }) => statement.type === "goal")],
          open: laid, roots: [POST], laid, knot: { second: 0.5, pose, asked: [], parts: [] }, near: pose, starts: () => "rest",
        };
        const wishes = valueOf(wishMass(timed, first.pieces, group, [target]));
        assert.deepEqual(wishes.map(({ second }) => second), [0.3, 0.7]);
        let catches: ReadonlyMap<number, readonly number[]> = new Map();
        const preview = valueOf(weighTargets(timed, first, step, [0.3, 0.5, 0.7], (_changed, _pieces, arrivals) => {
          catches = arrivals;
        }));
        assert.deepEqual([...catches], [[0.7, [POST]]], "only the support after the free interval receives the body");
        const centre = preview.get(0.5)!.find(({ bodies }) => bodies.includes(POST))!.centre;
        // Gravity adds 0.196133 m above the line joining the two heights over 0.4 s.
        near(centre[1]!, loweredCentreY(0) + rise / 2 + 0.196133, TRIAL_SETTING.tolerance.distance, "mid-flight height");
      });
    });
  }

  describe("two posts whose trunks touch", (): void => {
    const APART: number = 0.6;
    /** Each trunk states a place 0.25 m aside, so 0.1 m is left between the posts. */
    const touchOf = (load: number, isLeft: boolean, carries = false) => {
      const post = (id: string, x: number, weight: number) =>
        placeBody(id, createPostRig(0, weight), { place: { position: { x, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } });
      const stands = (id: string, x: number) => {
        const [floor, sole] = [offsetFrom(onBody("ground", "floor"), { x, y: 0, z: 0 }), onBody(id, "sole")];
        return id === "other" && !isLeft
          ? [meetAt("other-stands", spanOf(atMoment("begin")), floor, sole)]
          : [
              meetAt(`${id}-before`, spanOf(atMoment("begin"), atMoment("off")), floor, sole),
              meetAt(`${id}-after`, spanOf(atMoment("on")), floor, sole),
            ];
      };
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING, id: "touch", end: atMoment("end"),
        bodies: [placeGround(), post("post", 0, 1), post("other", APART, load), ...(carries ? [post("pack", 0, 2)] : [])],
        statements: [
          momentAt("begin", 0), momentAt("off", 0.3), momentAt("touch", 0.45), momentAt("part", 0.55), momentAt("on", 0.7), momentAt("end", 1),
          ...stands("post", 0), ...stands("other", APART),
          {
            type: "relation", id: "touches", meet: "frames", during: spanOf(atMoment("touch"), atMoment("part")),
            a: offsetFrom(onBody("post"), { x: 0.25, y: 0.5, z: 0 }), b: offsetFrom(onBody("other"), { x: -0.25, y: 0.5, z: 0 }),
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          },
        ],
      };
      return withTimed(staging, (timed) => {
        const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
        assert.ok(timed.steps[step]!.stretches.some(({ body }) => body === POST + 1), "one step moves both");
        const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
        const { groups } = valueOf(findMassGroups(timed, first.pieces, step, askLed(timed, step), first.outside));
        if (carries) {
          const pack = POST + 2;
          const pieces = [...first.pieces.filter(({ body }) => body !== pack),
            ...first.pieces.filter(({ body }) => body === POST).map((piece) => ({ ...piece, body: pack }))];
          const paired = groups.map((group) => ({
            ...group,
            phases: group.phases.flatMap((one) => one.interval.start === 0.45 ? [
              { ...one, interval: { ...one.interval, end: 0.5 },
                bodies: group.body === POST ? [...one.bodies, pack] : one.bodies },
              { ...one, interval: { ...one.interval, start: 0.5 } },
            ] : [one]),
          }));
          const [left, right] = [POST, POST + 1].map((body) => valueOf(placeByContacts(
            timed, pieces, paired.find((group) => group.body === body)!, paired,
          )).filter(({ second }) => second === 0.45 || second === 0.55));
          assert.deepEqual(left!.map(({ second }) => second), [0.45, 0.55]);
          assert.deepEqual(right!.map(({ second }) => second), [0.45, 0.55]);
          for (const [index, mass] of [3, 1].entries()) {
            const x = left![index]!.centre.x;
            const y = right![index]!.centre.x;
            near(y - x, 0.5, 1e-9, "closed contact");
            near(mass * x + y, APART, 1e-9, "conserved first moment");
          }
        }
        return [POST, POST + 1].map((body) => {
          const group = groups.find((one) => one.body === body)!;
          return {
            touching: group.phases.find(({ interval }) => interval.start === 0.45)!,
            flights: supportFlights(timed, group).map(({ before, after }) => [before.interval.end, after.interval.start]),
            asked: valueOf(wishMass(timed, first.pieces, group, [])).filter(({ second }) => second === 0.45 || second === 0.55).map(({ second, along }) => ({
              second, held: along.length,
              x: along.reduce((sum, { direction, place }) => sum + direction.x * place, 0),
            })),
          };
        });
      });
    };

    test("a burden released during contact changes only the departing mass ratio", () => {
      touchOf(1, true, true);
    });

    test.each([1, 3])("they share the way to their contact in the air by their masses (the other one %d times as heavy)", (load): void => {
      const [post, other] = touchOf(load, true);
      assert.deepEqual([post!.flights, other!.flights], [[[0.3, 0.7]], [[0.3, 0.7]]], "a push between them bears neither");
      const way: number = 0.1 * load / (1 + load);
      for (const [asked, x] of [[post!.asked, way], [other!.asked, APART - 0.1 + way]] as const) {
        assert.deepEqual(asked.map(({ second, held }) => [second, held]), [[0.45, 3], [0.55, 3]], JSON.stringify(asked));
        for (const one of asked) near(one.x, x, 1e-6, `place at ${one.second} s`);
      }
    });

    test("one that touches a standing body does not fly on past it", (): void => {
      const [post] = touchOf(1, false);
      assert.deepEqual(post!.flights, []);
      // The contact gives the root of the flying one its place, so the ground bears both as one mass and no mass has to bring them together.
      assert.deepEqual([post!.touching.bodies, post!.touching.contacts.length, post!.asked], [[POST, POST + 1], 1, []]);
    });
  });

  test("a landing height kept from the start places the mass like the stated one, and one kept from the landing does not", (): void => {
    // The sole starts 5 cm below the plane over which the landing measures its height.
    const plane = offsetFrom(onBody("ground", "floor"), { x: 0, y: 0.05, z: 0 });
    const heightsOf = (y: NonNullable<IAutoMovieDirections["y"]>): readonly number[] => withTimed({
      ...TRIAL_SETTING, id: "kept-height", end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("post", createPostRig(), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("off", 0.3), momentAt("on", 0.7), momentAt("end", 1),
        meetAt("before", spanOf(atMoment("begin"), atMoment("off")), onBody("ground", "floor"), onBody("post", "sole")),
        meetAt("after", spanOf(atMoment("on")), plane, onBody("post", "sole"), { hold: { y } }),
      ],
    }, (timed) => {
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
      const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
      const group = valueOf(findMassGroups(timed, first.pieces, step, askLed(timed, step), first.outside)).groups.find(
        ({ body }) => body === POST,
      )!;
      return valueOf(wishMass(timed, first.pieces, group, []))
        .filter(({ second }) => second === 0.7)
        .flatMap(({ along }) => along)
        .filter(({ direction }) => Math.abs(direction.y) > 0.5)
        .map(({ direction, place }) => direction.y * place);
    });
    for (const y of [{ type: "held", value: -0.05 }, { type: "kept", at: atMoment("begin") }] as const) {
      const heights: readonly number[] = heightsOf(y);
      assert.equal(heights.length, 1, `${y.type}: ${JSON.stringify(heights)}`);
      near(heights[0]!, loweredCentreY(0), TRIAL_SETTING.tolerance.distance, y.type);
    }
    assert.deepEqual(heightsOf({ type: "kept", at: atMoment("on") }), []);
  });

  test("a landing wants the mass where its solved pose has the root, though the movement before stood beside it", (): void => {
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "posed-landing", end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("post", createPostRig(), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("off", 0.3), momentAt("on", 0.7), momentAt("end", 1),
        meetAt("before", spanOf(atMoment("begin"), atMoment("off")), onBody("ground", "floor"), onBody("post", "sole")),
        meetAt("after", spanOf(atMoment("on")), onBody("ground", "floor"), onBody("post", "sole")),
      ],
    };
    withTimed(staging, (timed) => {
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
      const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
      const group = valueOf(findMassGroups(timed, first.pieces, step, askLed(timed, step), first.outside)).groups.find(
        ({ body }) => body === POST,
      )!;
      const pose: IAutoMovieResolvedPose = {
        bodies: [{ body: POST, root: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: Float64Array.of(0), velocity: null, rates: null }],
      };
      const laid = [{ body: POST, root: true, coordinates: Int32Array.of(0) }];
      const target: IPosedTarget = {
        second: 0.7, statements: [timed.staging.statements.findIndex(({ statement }) => statement.type === "relation" && statement.id === "after")],
        open: laid, roots: [POST], laid, knot: { second: 0.7, pose, asked: [], parts: [] }, near: pose, starts: () => "rest",
      };
      // The ankle keeps the sole at its place under a root that stands 1 mm beside that of the pose.
      const bend: number = (Math.asin(0.01) * 180) / Math.PI;
      const place = (sign: number): readonly IAutoMovieResolvedPieces[] => first.pieces.map((one) => (one.body === POST
        ? {
            ...one,
            place: { kind: "place", width: 3, times: Float64Array.of(one.interval.start, one.interval.end), coefficients: Float64Array.of(0, 0, 0, 0, 0.1, 0, 0, 0, sign * 0.001, 0, 0, 0) },
            coordinates: [null], still: Float64Array.of(sign * bend),
          }
        : one));
      for (const sign of [1, -1]) {
        const wish = valueOf(wishMass(timed, place(sign), group, [target])).filter(({ second }) => second === 0.7).flatMap(({ along }) => along).find(
          ({ direction }) => Math.abs(direction.z) > 0.5,
        )!;
        // Only the foot of 1 kg of 10 lies aside, with its middle 0.05 m below the ankle.
        near(Math.abs(wish.direction.z * wish.place), 0.00005, 1e-5, `root ${sign} mm aside`);
      }
    });
  });

  test("a displaced terminal landing keeps its arrival wish and recovers to the natural stance offset by phase end", (): void => {
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "displaced-terminal-landing", end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("post", createPostRig(0.05), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("off", 0.3), momentAt("on", 0.7), momentAt("end", 1.2),
        meetAt("before", spanOf(atMoment("begin"), atMoment("off")), offsetFrom(onBody("ground", "floor"), { x: 0, y: 0, z: 0.05 }), onBody("post", "sole")),
        meetAt("after", spanOf(atMoment("on")), offsetFrom(onBody("ground", "floor"), { x: 0, y: 0, z: 0.05 }), onBody("post", "sole")),
      ],
    };
    withTimed(staging, (timed) => {
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
      const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
      const group = valueOf(findMassGroups(timed, first.pieces, step, askLed(timed, step), first.outside)).groups.find(
        ({ body }) => body === POST,
      )!;
      const laid = [{ body: POST, root: true, coordinates: Int32Array.of(0) }];
      const afterIndex = timed.staging.statements.findIndex(({ statement }) => statement.type === "relation" && statement.id === "after");
      const targetAt = (x: number): IPosedTarget => {
        const pose: IAutoMovieResolvedPose = {
          bodies: [{ body: POST, root: { position: { x, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: Float64Array.of(0), velocity: null, rates: null }],
        };
        return {
          second: 0.7, statements: [afterIndex],
          open: laid, roots: [POST], laid, knot: { second: 0.7, pose, asked: [], parts: [] }, near: pose, starts: () => "rest",
        };
      };
      // Undisplaced vertical hop over asymmetric sole offset (z = 0.05): no extra terminal wish emitted.
      const vertical = valueOf(wishMass(timed, first.pieces, group, [targetAt(0)]));
      assert.deepEqual(vertical.map(({ second }) => second), [0.3, 0.7]);
      // Displaced landing (+0.05 m along x): landing instant keeps +0.05 m, terminal phase end recovers to 0 m (and z stays 0 m, not +0.05 m).
      const displaced = valueOf(wishMass(timed, first.pieces, group, [targetAt(0.05)]));
      assert.deepEqual(displaced.map(({ second }) => second), [0.3, 0.7, 1.2]);
      const atLanding = displaced.find(({ second }) => second === 0.7)!.along;
      const atEnd = displaced.find(({ second }) => second === 1.2)!.along;
      const axisOf = (along: AutoMovieKinematicsMassMovement.IWish["along"], key: "x" | "z"): number => {
        const row = along.find(({ direction }) => Math.abs(direction[key]) > 0.5)!;
        return row.direction[key] * row.place;
      };
      near(axisOf(atLanding, "x"), 0.05, 1e-6, "arrival keeps displaced x");
      near(axisOf(atEnd, "x"), 0, 1e-6, "terminal stance recovers x to natural offset");
      near(axisOf(atEnd, "z"), 0, 1e-6, "asymmetric foot offset does not shift z");
    });
  });

  test("a rotated mass goal keeps the declared range on its own axes beside a contact", () => {
    const [explicit] = collectWishes(
      { x: { type: "held", value: 0.04 }, y: { type: "open" }, z: { type: "held", value: -0.02 } },
      35, 0, true, undefined, undefined, [], 0.013,
    );
    assert.equal(explicit!.along.length, 2);
    for (const { direction, place, within } of explicit!.along) {
      assert.ok(within && Math.abs(direction.y) <= 1e-12);
      near(within.least, place - 0.013, 1e-12, "lower limit");
      near(within.most, place + 0.013, 1e-12, "upper limit");
    }
  });

  test("a contact beside a mass goal leaves its open directions free", (): void => {
    const wishes = collectWishes(
      { x: { type: "open" }, y: { type: "open" }, z: { type: "held", value: 0 } },
      0,
      -0.07,
      true,
    );
    assert.equal(wishes.length, 1);
    assert.equal(wishes[0]!.along.length, 1);
    near(wishes[0]!.along[0]!.direction.z, 1, 1e-12, "only the stated direction");
  });

  test("a seat wants the mass over itself in the directions that it holds, and a sole beside it wants nothing", (): void => {
    const hold: IAutoMovieDirections = { x: { type: "open" }, turnX: { type: "open" } };
    const [seated, ...others] = collectWishes(null, 0, 0.06, true, undefined, hold);
    assert.equal(others.length, 0);
    assert.equal(seated!.along.length, 2, "x is open");
    for (const { direction } of seated!.along) near(direction.x, 0, 1e-12, "held direction");
    const up = seated!.along.find(({ direction }) => Math.abs(direction.y) > 0.5)!;
    near(up.direction.y * up.place, loweredCentreY(0.06), 1e-6, "height of the seated mass");
  });

  test("a horizontal mass wish with open height preserves the lowered vertical centre from the solved target pose", (): void => {
    const wishes = collectWishes(
      { x: { type: "held", value: 0 }, y: { type: "open" }, z: { type: "held", value: 0 } },
      0,
      0.06,
    );
    assert.equal(wishes.length, 2, "explicit horizontal mass wish plus vertical complement from target pose");
    const [explicit, complement] = wishes;
    assert.equal(explicit!.along.length, 2);
    assert.equal(complement!.along.length, 1);
    near(Math.abs(complement!.along[0]!.direction.x), 0, 1e-12, "complement x");
    near(Math.abs(complement!.along[0]!.direction.y), 1, 1e-12, "complement y");
    near(Math.abs(complement!.along[0]!.direction.z), 0, 1e-12, "complement z");
    const sign: number = complement!.along[0]!.direction.y;
    near(sign * complement!.along[0]!.place, loweredCentreY(0.06), 1e-6, "preserves lowered target CoM.y");
  });

  test("a yaw-rotated horizontal mass wish still fills only the open vertical direction from the target pose", (): void => {
    const wishes = collectWishes(
      { x: { type: "held", value: 0 }, y: { type: "open" }, z: { type: "held", value: 0 } },
      35,
      0.05,
    );
    assert.equal(wishes.length, 2);
    const [explicit, complement] = wishes;
    assert.equal(explicit!.along.length, 2);
    assert.equal(complement!.along.length, 1);
    for (const { direction } of explicit!.along)
      near(AutoMovieGeometryVector3.dot(direction, complement!.along[0]!.direction), 0, 1e-12, "orthogonal to explicit directions");
    near(Math.abs(complement!.along[0]!.direction.y), 1, 1e-12, "vertical complement");
    const sign: number = complement!.along[0]!.direction.y;
    near(sign * complement!.along[0]!.place, loweredCentreY(0.05), 1e-6, "preserves lowered target CoM.y");
  });

  test("a full 3D mass wish covers all directions and skips the solved target pose", (): void => {
    const wishes = collectWishes(
      { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } },
      0,
      0.06,
    );
    assert.equal(wishes.length, 1, "full 3D mass wish leaves no open direction for the target pose");
    assert.equal(wishes[0]!.along.length, 3);
  });

  test("without an explicit mass wish the solved target pose supplies all three axes", (): void => {
    const wishes = collectWishes(null, 0, 0.06);
    assert.equal(wishes.length, 1);
    assert.equal(wishes[0]!.along.length, 3);
    near(wishes[0]!.along[1]!.place, loweredCentreY(0.06), 1e-6, "target CoM.y");
  });

  test("a mass at rest stays until its first pose begins, unless something there begins at once or a contact leaves before", (): void => {
    const bends = (id: string, from: string | null): IAutoMovieStagingStatement => ({
      ...goalOnValue({ id, at: atMoment("middle"), body: "post", of: "ankle", axis: "bend", value: 0, spread: 5 }),
      ...(from === null ? {} : { approach: { from: atMoment(from) } }),
    });
    const moments = [momentAt("early", 0.1), momentAt("still", 0.2), momentAt("later", 0.3)];
    const secondsOf = (...asked: readonly IAutoMovieStagingStatement[]) => {
      const wishes = collectWishes(null, 0, 0.06, false, undefined, undefined, [...moments, ...asked]);
      for (const { second, along } of wishes)
        near(along.reduce((sum, { direction, place }) => sum + direction.y * place, 0), loweredCentreY(second < 0.5 ? 0 : 0.06), 1e-6, `height at ${second} s`);
      return wishes.map(({ second }) => second);
    };
    assert.deepEqual(secondsOf(bends("bends", "still")), [0.2, 0.5]);
    assert.deepEqual(secondsOf(bends("bends", "later"), bends("other", "still")), [0.2, 0.5], "the earliest begin counts");
    assert.deepEqual(secondsOf(bends("bends", "still"), bends("other", null)), [0.5], "one begins at once");
    const leaves = meetAt("leaves", spanOf(atMoment("begin"), atMoment("early")), onBody("ground", "floor"), onBody("post", "sole"));
    assert.deepEqual(secondsOf(bends("bends", "still"), leaves), [0.5], "the load moves over what is left");
    for (const end of ["still", "later"] as const) {
      const release = meetAt("release", spanOf(atMoment("begin"), atMoment(end)),
        onBody("ground", "floor"), onBody("post", "sole"));
      assert.deepEqual(secondsOf(bends("bends", "still"), release),
        end === "still" ? [0.5] : [0.2, 0.5], "the approach needs the support on its outgoing side");
    }
  });
});

/** @param load How many times as heavy as 10 kg it is. */
function createPostRig(soleZ: number = 0, load: number = 1): IAutoMovieRig {
  const bar = (id: string, from: number, to: number, weight: number): ReturnType<typeof createBarLink> =>
    createBarLink({
      id, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.05, material: "surface", mass: weight, centre: 0.5, gyration: 0.3,
    });
  return {
    type: "rig", id: "post",
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("trunk", 0, 1.0, 9 * load), bar("foot", -0.1, 0, load)],
    joints: [{
      id: "ankle", parent: "trunk", child: "foot", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 40 }, rest: 0 }] },
    }],
    sites: [{
      id: "sole", material: "surface",
      surface: { type: "patch", outline: [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }] },
      on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.1, z: soleZ }, rotation: turnBy("x", 180) } },
    }],
  };
}

/** Expected CoM.y of the post when its root starts at y = 0.1 and drops by `drop` metres. */
function loweredCentreY(drop: number): number {
  // 9 kg trunk centred at root.y + 0.5, 1 kg foot centred at root.y - 0.05 -> CoM.y = root.y + 0.445.
  return 0.1 - drop + 0.445;
}

function collectWishes(
  hold: IAutoMovieDirections | null,
  yawDeg: number,
  drop: number,
  contact: boolean = false,
  terminalSpeed?: number,
  seat?: IAutoMovieDirections,
  asked: readonly IAutoMovieStagingStatement[] = [],
  radius?: number,
): readonly AutoMovieKinematicsMassMovement.IWish[] {
  const at: string = terminalSpeed === undefined ? "middle" : "end";
  const weight = { type: "mass" as const, bodies: ["post"] };
  const ref = offsetFrom({ type: "held", frame: weight, at: atMoment("begin") }, TRIAL_ORIGIN.position, turnBy("y", yawDeg));
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "wish-mass", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("post", createPostRig(), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("middle", 0.5), momentAt("end", 1),
      meetAt("stands", spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("post", "sole")),
      ...(seat === undefined
        ? []
        : [meetAt("rests", spanOf(atMoment(at)), onBody("ground", "floor"), onBody("post"), { hold: seat })]),
      ...(hold === null
        ? []
        : [{
            type: "goal" as const, id: "above", when: { type: "moment" as const, at: atMoment(at) },
            aim: {
              type: "frame" as const, in: ref, frame: weight, hold,
              ...(radius === undefined ? {} : { tolerance: { distance: radius } }),
              ...(terminalSpeed === undefined ? {} : {
                velocity: { linear: { x: 0, y: 0, z: terminalSpeed } }, speedTolerance: 0.01,
              }),
            },
          }]),
      ...asked,
    ],
  };
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Inline rig."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
  const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
  const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
  const group = valueOf(findMassGroups(timed, first.pieces, step, askLed(timed, step), first.outside)).groups.find(
    ({ body }) => body === POST,
  )!;
  const pose: IAutoMovieResolvedPose = {
    bodies: [
      { body: 0, root: TRIAL_ORIGIN, values: new Float64Array(), velocity: null, rates: null },
      { body: POST, root: { position: { x: 0, y: 0.1 - drop, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, values: Float64Array.of(0), velocity: null, rates: null },
    ],
  };
  // Sanity-check the helper formula against kinematics' own `massAt`.
  near(valueOf(massAt(passes, timed.staging, pose, [POST])).centre.y, loweredCentreY(drop), 1e-12, "massAt sanity");
  const goalIndex: number = timed.staging.statements.findIndex(({ statement }) => statement.type === "goal");
  const standIndex: number = timed.staging.statements.findIndex(({ statement }) => statement.type === "relation");
  const laid = [{ body: POST, root: true, coordinates: Int32Array.of(0) }] as const;
  const second: number = terminalSpeed === undefined ? 0.5 : 1;
  const target: IPosedTarget = {
    second,
    statements: contact ? [standIndex, goalIndex] : [goalIndex >= 0 ? goalIndex : standIndex],
    open: laid,
    roots: [POST],
    laid,
    knot: { second, pose, asked: [], parts: [] },
    near: pose,
    starts: () => "rest",
  };
  return valueOf(wishMass(timed, first.pieces, group, [target]));
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
