import type {
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { refuseMass } from "../mass-movement/refuseMass";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { leadTargets } from "../target-solving/leadTargets";
import { weighTargets } from "../target-solving/weighTargets";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { keepRoot } from "../test/trial/keepRoot";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { layWays } from "../way-playing/layWays";
import type { IMassAsked } from "./IMassAsked";
import type { IMassFound } from "./IMassFound";
import { weighLinks } from "../tree-sweep/weighLinks";
import { askLed } from "./askLed";
import { assumedMasses } from "./assumedMasses";
import { findLed } from "./findLed";
import { findMassGroups } from "./findMassGroups";
import { massDuring } from "./massDuring";
import { moveMasses } from "./moveMasses";
import { placeMasses } from "./placeMasses";
import { readMass } from "./readMass";

/** Number of the post among the bodies of its staging. */
const POST: number = 1;

describe("What a solve hears of a common mass", (): void => {
  test.each([16, 32])("%i missing mass declarations require no dummy pose sweep", (count) => {
    onFirstWay(standing(1.2, 60, false, true), (timed) => {
      const { rig } = timed.staging.bodies[POST]!;
      const missing = {
        ...rig, mass: null, rig: { ...rig.rig, links: rig.rig.links.map((link) => ({ ...link, mass: null })) },
      };
      const expected = weighLinks(missing).findings;
      assert.ok(expected.length > 0);
      let coordinates = 0;
      const counted = {
        ...missing,
        get coordinates() { ++coordinates; return rig.coordinates; },
      };
      for (let i = 0; i < count; ++i) assert.deepEqual(assumedMasses(counted), expected);
      assert.equal(coordinates, 0);
    });
  });

  test.each([16, 32])("a root already led in flight reads no ranks among %i statements", (count) => {
    onFirstWay(standing(1.2, 60, false, true), (timed, first, step) => {
      const { movement } = valueOf(moveMasses(timed, first, first.pieces, step, [], [], ""));
      const record = movement.masses.find(({ interval }) => interval.start <= 0.5 && interval.end >= 0.5)!;
      const flight = { ...movement, masses: [{ ...record, leads: true, load: null }] };
      let reads = 0;
      const sample = timed.staging.statements[0]!;
      const statements = Array.from({ length: count }, () => ({
        ...sample, get rank() { ++reads; return sample.rank; },
      }));
      const counted = { ...timed, staging: { ...timed.staging, statements } };
      assert.deepEqual(valueOf(placeMasses(counted, flight, 0.5)), []);
      assert.equal(reads, 0);
      const heard = valueOf(placeMasses(counted, flight, 0.5, true));
      assert.equal(heard.length, 1);
      assert.equal(reads, count);
    });
  });

  test("the record of a mass tells whether its root follows it, so no plan of the roots is read", (): void => {
    onFirstWay(standing(1.2, 60, false, true), (timed, first, step) => {
      const { movement } = valueOf(moveMasses(timed, first, first.pieces, step, [], [], ""));
      const before: readonly IMovement.IMass[] = movement.masses.filter(({ interval }) => interval.end <= 0.5);
      assert.ok(before.length > 0);
      let stages: number = 0;
      let plans: number = 0;
      const counted: ITimed = {
        ...timed,
        get staging(): ITimed["staging"] { ++stages; return timed.staging; },
        get rolling(): ITimed["rolling"] { ++plans; return timed.rolling; },
      };
      assert.deepEqual(valueOf(placeMasses(counted, first, 0.5)), []);
      const empty: number = plans;
      assert.deepEqual(valueOf(placeMasses(counted, { ...movement, masses: before }, 1)), []);
      const inactive: number = plans - empty;
      const unused: number = stages;

      // Both contacts apply at the handover. Only the later record supplies a centre.
      const preview = valueOf(placeMasses(counted, movement, 0.5, true));
      const settled = valueOf(placeMasses(counted, movement, 0.5));
      const active: number = plans - empty - inactive;
      assert.ok(stages > unused);
      assert.deepEqual(preview.map(({ edges }) => edges.length), [4, 0, 4]);
      assert.deepEqual(preview.filter(({ edges }) => edges.length > 0), settled);
      const next = massDuring(movement.masses, POST)(0.5, "right")!;
      const { value, rate } = readMass(next, 0.5, "right");
      assert.deepEqual(preview[1]!.centre, [value.x, value.y, value.z]);
      assert.deepEqual(preview[1]!.velocity, rate);

      const missing = refuseMass("support", "missing", null, "Friction", "No friction was given.", "State friction.");
      const failed: ITimed = { ...timed, passes: { ...timed.passes, measureSupport: () => missing } };
      // Borders that cannot be told are left out, and the places of the masses stay.
      for (const [isOpen, places] of [[true, preview], [false, settled]] as const)
        assert.deepEqual(valueOf(placeMasses(failed, movement, 0.5, isOpen)), places.filter(({ edges }) => edges.length === 0));
      assert.deepEqual({ empty, inactive, active, unused }, { empty: 0, inactive: 0, active: 0, unused: 0 });
    });
  });

  test("where contacts only come or only go, those on the side that has them all give the borders", (): void => {
    for (const [from, to] of [["middle", "end"], ["begin", "middle"]] as const) {
      const base: IAutoMovieStaging = standing(1.2, 60, false);
      const staging: IAutoMovieStaging = {
        ...base,
        statements: [...base.statements, meetAt(
          "leans-on", spanOf(atMoment(from), atMoment(to)), onBody("ground", "floor"), onBody("post", "ball"),
        )],
      };
      onFirstWay(staging, (timed, first, step) => {
        const { movement } = valueOf(moveMasses(timed, first, first.pieces, step, [], [], ""));
        const [before, behind] = recordsAtMiddle(movement);
        assert.deepEqual([before.bearing.length, behind.bearing.length], from === "middle" ? [1, 2] : [2, 1]);
        const [borders, ...others] = valueOf(placeMasses(timed, { ...movement, masses: [before, behind] }, 0.5))
          .flatMap(({ edges }) => (edges.length > 0 ? [edges] : []));
        assert.equal(others.length, 0);
        // The sole reaches 0.1 m to each side, and the ball another 0.1 m to one side of it.
        const reached: number[] = borders!
          .filter(({ normal }) => Math.abs(normal.z) > 0.5).map(({ most }) => most).sort((one, other) => one - other);
        assert.equal(reached.length, 2);
        near(reached[0]!, 0.1, TRIAL_SETTING.tolerance.distance, "border of the sole");
        near(reached[1]!, 0.2, TRIAL_SETTING.tolerance.distance, "border of the ball");
      });
    }
  });

  test("contacts that one side names without having them leave the other side its own borders", (): void => {
    onFirstWay(standing(1.2, 60, false, true), (timed, first, step) => {
      const { movement } = valueOf(moveMasses(timed, first, first.pieces, step, [], [], ""));
      const [before, behind] = recordsAtMiddle(movement);
      const both: Int32Array = Int32Array.of(...before.bearing, ...behind.bearing);
      assert.equal(both.length, 2);
      const bordersOf = (one: IMovement.IMass, other: IMovement.IMass): number =>
        valueOf(placeMasses(timed, { ...movement, masses: [one, other] }, 0.5)).filter(({ edges }) => edges.length > 0).length;
      // Each side has only the relation of its own time, whatever its record names.
      assert.equal(bordersOf(before, behind), 2);
      assert.equal(bordersOf(before, { ...behind, bearing: both }), 2);
      assert.equal(bordersOf({ ...before, bearing: both }, behind), 2);
    });
  });

  test("a carried load cannot enlarge the sole supporting its bearer", (): void => {
    for (const [height, mass] of [[0.6, 30], [2.5, 400]] as const) {
      const base: IAutoMovieStaging = standing(height, mass, false);
      const load: IAutoMovieRig = createBlockRig({
        id: "load", mass: 2, half: { x: 0.2, y: 0.1, z: 0.2 },
        sites: [{
          id: "bottom", patch: { x: 0.2, z: 0.2 },
          frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("x", 180) },
        }],
      });
      const { places } = inspect({
        ...base,
        bodies: [...base.bodies, placeBody("load", load, {
          place: { position: { x: 0, y: height + 0.2, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        })],
        statements: [...base.statements, keepRoot("load"), meetAt(
          "rests", spanOf(atMoment("begin")), offsetFrom(onBody("post"), { x: 0, y: height, z: 0 }),
          onBody("load", "bottom"), { lead: 0, hold: { turnY: { type: "open" } } },
        )],
      });
      const edges = places.filter(({ bodies }) => bodies.includes(POST)).flatMap(({ edges }) => edges);
      assert.equal(edges.length, 4);
      for (const edge of edges) near(edge.most, 0.1, TRIAL_SETTING.tolerance.distance, "sole border");
    }
  });

  test("the joints get the borders of the support, and the place only where the root does not follow the mass", (): void => {
    for (const [height, mass] of [[0.6, 30], [2.5, 400]] as const) {
      const carried = inspect(standing(height, mass, false));
      const kept = inspect(standing(height, mass, true));
      assert.deepEqual([carried.isLed, kept.isLed], [true, false]);
      for (const { places } of [carried, kept]) {
        const borders = places.filter(({ edges }) => edges.length > 0);
        assert.equal(borders.length, 1);
        assert.deepEqual(borders[0]!.centre, [null, null, null]);
      }
      const askedOf = ({ places }: typeof carried): number => places.filter(({ centre }) => centre.some((value) => value !== null)).length;
      assert.deepEqual([askedOf(carried), askedOf(kept)], [0, 1]);
    }
  });

  test("a pose that is not solved yet hears the borders of a mass at rest while its contacts stay", (): void => {
    for (const [height, mass] of [[0.6, 30], [2.5, 400]] as const) {
      const [place, ...others] = weigh(standing(height, mass, false), 0.5);
      assert.equal(others.length, 0);
      assert.deepEqual(place!.centre, [null, null, null]);
      // The sole reaches 0.1 m to each side of the root, whatever stands on it.
      assert.equal(place!.edges.length, 4);
      for (const { normal, most } of place!.edges) {
        near(Math.max(Math.abs(normal.x), Math.abs(normal.z)), 1, 1e-6, "direction");
        near(most, 0.1, TRIAL_SETTING.tolerance.distance, "border");
      }
    }
  });

  test("where the contacts change it hears the place of the mass that was moved first", (): void => {
    for (const [height, mass] of [[0.6, 30], [2.5, 400]] as const) {
      const places = weigh(standing(height, mass, false, true), 0.5);
      const asked = places.filter(({ centre }) => centre.some((value) => value !== null));
      assert.equal(asked.length, 1);
      near(asked[0]!.centre[0]!, 0, 0.1, "over the sole along X");
      near(asked[0]!.centre[2]!, 0, 0.1, "over the sole along Z");
      assert.ok(places.some(({ edges }) => edges.length > 0));
    }
  });

  test("goals that state the root where its contacts change need no movement of its mass", (): void => {
    for (const [height, mass] of [[0.6, 30], [2.5, 400]] as const)
      for (const isStated of [true, false]) {
        const base: IAutoMovieStaging = standing(height, mass, false, true);
        const goals = (isStated ? ["middle", "end"] : ["end"]).map((at) =>
          goalOnPlace(`at-${at}`, atMoment(at), onBody("post"), { x: 0, y: 0.1, z: 0 }));
        onFirstWay({ ...base, statements: [...base.statements, ...goals] }, (source, first, step) => {
          let moves: number = 0;
          const timed: ITimed = { ...source, passes: { ...source.passes, moveMass: (...args) => {
            ++moves;
            return source.passes.moveMass(...args);
          } } };
          const heard = valueOf(weighTargets(timed, first, step, [0.5])).get(0.5)!;
          const previews: number = moves;
          valueOf(moveMasses(timed, first, first.pieces, step, [], [], ""));
          assert.deepEqual([previews, moves - previews], isStated ? [0, 0] : [1, 1]);
          assert.equal(heard.length === 0, isStated);
        });
      }
  });

  test("a changing support shares the preview groups only for the same pieces, loads and request", () => {
    onFirstWay(standing(1.2, 60, false, true), (source, first, step) => {
      // Each fresh grouping asks for one order per phase, on opposite sides of the handover.
      const phases = [["stands"], ["goes-on"]];
      const orders: string[][] = [];
      let solves = 0;
      const timed: ITimed = {
        ...source,
        passes: {
          ...source.passes,
          orderSolve: (props) => {
            orders.push(Array.from(props.active, (number) => props.staging.statements[number]!.statement.id));
            return source.passes.orderSolve(props);
          },
          solvePose: (...args) => {
            ++solves;
            return source.passes.solvePose(...args);
          },
        },
      };
      const preview = valueOf(weighTargets(timed, first, step, [0.5]));
      assert.ok(preview.get(0.5)!.some(({ centre }) => centre[0] !== null));
      assert.deepEqual(orders, phases);
      const asked = askLed(timed, step);
      const { pieces, outside } = first;
      const pushed: IMovement["outside"] = {
        ...outside,
        influences: {
          ...outside.influences,
          pushes: [{
            body: POST, second: 0.25, statement: -1, impulse: { x: 0.05, y: 0, z: 0 },
            at: { x: 0, y: 0.6, z: 0 },
          }],
        },
      };
      const loaded: IMovement["outside"] = {
        ...outside,
        influences: {
          ...outside.influences,
          forces: [{
            body: POST, statement: -1, moment: null,
            force: { kind: "place", width: 3, times: Float64Array.of(0, 1),
              coefficients: Float64Array.of(0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
          }],
        },
      };
      const given = (acting: IMovement["outside"]): IMassFound => ({
        pieces, outside: acting, asked,
        ...valueOf(findMassGroups(timed, pieces, step, asked, acting)),
      });
      const known: IMassFound = given(outside);
      const hit: IMassFound = given(pushed);
      assert.ok(hit.groups[0]!.phases.some(({ interval }) => interval.start === 0.25));
      const move = (previous?: IMassFound) => {
        orders.length = 0;
        const { movement, held } = valueOf(moveMasses(timed, first, pieces, step, [], [], "/before", undefined, previous));
        return { masses: movement.masses, pieces: movement.pieces, held };
      };
      const cold = move();
      assert.ok(cold.masses.length > 0);
      assert.deepEqual(orders, phases);
      assert.deepEqual(move(known), cold);
      assert.deepEqual(orders, []);
      for (const previous of [
        hit, given(loaded), { ...known, pieces: pieces.slice() }, { ...known, outside: { ...outside } },
        { ...known, asked: asked.map((one) => ({ ...one, until: 0.5 })) },
      ]) {
        assert.deepEqual(move(previous), cold);
        assert.deepEqual(orders, phases);
      }
      assert.equal(solves, 0);
    });
  });

  test.each([8, 16])("%i transfers rank the centre once and finish each pair of borders before the next", (count) => {
    const names = Array.from({ length: count + 2 }, (_, index) => "t" + index);
    const seconds = names.map((_, index) => index / (count + 1));
    const changes = seconds.slice(1, -1).reverse();
    onFirstWay({
      ...standing(1.2, 60, false), end: atMoment(names.at(-1)!),
      statements: [
        ...names.map((name, i) => momentAt(name, seconds[i]!)),
        ...names.slice(1).map((name, i) => meetAt("stand" + i,
          spanOf(atMoment(names[i]!), atMoment(name)), onBody("ground", "floor"), onBody("post", "sole"))),
      ],
    }, (timed, first, step) => {
      const expected = valueOf(weighTargets(timed, first, step, changes));
      const { statements } = timed.staging;
      let ranks = 0;
      let measures = 0;
      let consumed = 0;
      let peak = 0;
      let handed = 0;
      let drop = false;
      const counted: ITimed = {
        ...timed,
        staging: { ...timed.staging, statements: statements.map((one) => ({
          ...one, get rank() { if (measures) ++ranks; return one.rank; },
        })) },
        passes: {
          ...timed.passes,
          measureSupport: (props) => {
            const result = timed.passes.measureSupport(props);
            assert.ok(result.success);
            const support = result.value;
            ++measures;
            peak = Math.max(peak, measures - consumed);
            let taken = false;
            return { ...result, value: {
              ...support, reserve: drop ? -1 : support.reserve,
              get edges() {
                if (!taken) ++consumed;
                taken = true;
                return support.edges;
              },
            } };
          },
        },
      };
      const actual = valueOf(weighTargets(counted, first, step, changes, (changed) => {
        assert.deepEqual([...changed.keys()], changes);
        handed = consumed;
      }));
      assert.deepEqual(actual, expected);
      for (const one of actual.values()) assert.deepEqual(one.map(({ edges }) => edges.length), [4, 0, 4]);
      assert.deepEqual({ measures, consumed, peak, handed, ranks }, {
        measures: count * 2, consumed: count * 2, peak: 2, handed: count * 2, ranks: statements.length,
      });
      drop = true;
      measures = ranks = consumed = 0;
      const empty = valueOf(weighTargets(counted, first, step, changes, () => assert.fail("no survivors")));
      assert.ok([...empty.values()].every((places) => places.length === 0));
      assert.deepEqual([measures, consumed, ranks], [count * 2, 0, 0]);
    });
  });

  test("a reentrant observer cannot change the places by editing its handover", () => {
    onFirstWay(standing(1.2, 60, false, true), (timed, first, step) => {
      const fresh = () => valueOf(weighTargets(timed, first, step, [0.5]));
      const expected = fresh();
      const actual = valueOf(weighTargets(timed, first, step, [0.5], (changed) => {
        assert.deepEqual(fresh(), expected);
        if (changed instanceof Map) changed.clear();
      }));
      assert.deepEqual(actual, expected);
      assert.throws(() => weighTargets(timed, first, step, [0.5], () => {
        throw new Error("stopped after preview");
      }), /stopped after preview/);
      assert.deepEqual(fresh(), expected);
    });
  });

  test.each([8, 16])("%i previews need no second support reading after the handover", (count) => {
    onFirstWay(standing(1.2, 60, false, true), (timed, first, step) => {
      const expected = weighTargets(timed, first, step, [0.5]);
      let measurements = 0;
      let repeated = 0;
      const measured: ITimed = {
        ...timed,
        passes: {
          ...timed.passes,
          measureSupport: (props) => {
            ++measurements;
            return timed.passes.measureSupport(props);
          },
        },
      };
      for (let i = 0; i < count; ++i) {
        const before = measurements;
        let handed = before;
        const actual = weighTargets(measured, first, step, [0.5], (changed) => {
          assert.deepEqual(changed.get(0.5), [POST]);
          handed = measurements;
        });
        assert.ok(handed > before);
        repeated += measurements - handed;
        assert.deepEqual(actual, expected);
      }
      assert.equal(repeated, 0);
    });
  });

  test.each([8, 16])("%i refused and restored handovers keep the centre and only the measured borders", (count) => {
    onFirstWay(standing(1.2, 60, false, true), (timed, first, step) => {
      const fresh = valueOf(weighTargets(timed, first, step, [0.5])).get(0.5)!;
      assert.deepEqual(fresh.map(({ edges }) => edges.length), [4, 0, 4]);
      const missing = refuseMass("support", "missing", null, "Friction", "No friction was given.", "State friction.");
      let refused = 0;
      const reads: number[] = [];
      const counted: ITimed = {
        ...timed,
        passes: {
          ...timed.passes,
          measureSupport: (props) => {
            const relation = props.contacts[0]!.relation;
            reads.push(relation);
            return relation === refused || refused < 0 ? missing : timed.passes.measureSupport(props);
          },
        },
      };
      for (let i = 0; i < count; ++i) {
        refused = [3, 4, -1, 0][i % 4]!;
        reads.length = 0;
        const actual = valueOf(weighTargets(counted, first, step, [0.5])).get(0.5);
        assert.deepEqual(reads, [3, 4]);
        assert.deepEqual(actual, fresh.filter((_, index) =>
          index === 1 || (refused >= 0 && refused !== (index === 0 ? 3 : 4)),
        ));
      }
    });
  });

  test("where the contacts change, weighTargets reports the mass-moved preview pieces for changed bodies", (): void => {
    onFirstWay(standing(1.2, 60, false, true), (timed, first, step) => {
      let seenChanged: ReadonlyMap<number, readonly number[]> | null = null;
      let seenPiecesLength: number = 0;
      valueOf(
        weighTargets(timed, first, step, [0.5], (changed, pieces) => {
          seenChanged = changed;
          seenPiecesLength = pieces.length;
        }),
      );
      assert.ok(seenChanged !== null);
      assert.deepEqual((seenChanged as ReadonlyMap<number, readonly number[]>).get(0.5), [POST]);
      assert.ok(seenPiecesLength > 0);
    });
  });
});

describe("A mass of which a step finishes only a part", (): void => {
  test("it is found over its whole time and laid up to there", (): void => {
    for (const [height, mass] of [[0.6, 30], [2.5, 400]] as const)
      for (const until of [0.3, 0.5])
        onFirstWay(standing(height, mass, true), (timed, first, step) => {
          const move = (asked: IMassAsked): IMovement["masses"] =>
            valueOf(moveMasses(timed, first, first.pieces, step, [], [asked], "")).movement.masses;
          const whole = move({ body: POST, interval: { start: 0, end: 1 }, isLed: false });
          const part = move({ body: POST, interval: { start: 0, end: 1 }, until, isLed: false });
          assert.equal(part.at(-1)!.interval.end, until);
          for (const second of [0, until]) {
            const [one, other] = [whole, part].map((masses) => {
              const side = second === 0 ? "right" : "left";
              return readMass(massDuring(masses, POST)(second, side)!, second, side).value;
            });
            for (const axis of ["x", "y", "z"] as const)
              near(other![axis], one![axis], 2 * TRIAL_SETTING.tolerance.distance, `${axis} at ${second} s`);
          }
        });
  });

  test("a mass whose way is called off at a known second is laid no farther than it is looked at", (): void => {
    for (const [height, mass] of [[0.6, 30], [2.5, 400]] as const)
      onFirstWay(standing(height, mass, false, true), (timed, first, step) => {
        const targets = leadTargets(timed, first, step).targets.filter(({ second }) => second <= 0.5);
        assert.equal(targets.at(-1)?.second, 0.5);
        const cut: number = timed.schedule.seconds.indexOf(0.5);
        const move = (at: number | null, led: typeof targets): IMovement["masses"] =>
          valueOf(moveMasses({ ...timed, cut: at }, first, first.pieces, step, led, [], "")).movement.masses;
        const [whole, part] = [move(null, targets), move(cut, targets)];
        assert.deepEqual([whole.at(-1)!.interval.end, part.at(-1)!.interval.end], [1, 0.5]);
        // Without a pose nobody knows yet how far it counts.
        assert.equal(move(cut, []).at(-1)!.interval.end, 1);
        for (const second of [0, 0.25, 0.5]) {
          const [one, other] = [whole, part].map((masses) => {
            const side = second === 0 ? "right" : "left";
            return readMass(massDuring(masses, POST)(second, side)!, second, side).value;
          });
          for (const axis of ["x", "y", "z"] as const)
            near(other![axis], one![axis], TRIAL_SETTING.tolerance.distance, `${axis} at ${second} s`);
        }
      });
  });
});

/** The records of the post that end and that begin in the middle. */
function recordsAtMiddle({ masses }: Pick<IMovement, "masses">): readonly [BorneMass, BorneMass] {
  const recordOf = (at: (one: IMovement.IMass) => number): BorneMass => {
    const record: IMovement.IMass = masses.find((one) => one.bodies.includes(POST) && at(one) === 0.5)!;
    assert.ok("bearing" in record);
    return record;
  };
  return [recordOf(({ interval }) => interval.end), recordOf(({ interval }) => interval.start)];
}

/** A common mass outside a flight. */
type BorneMass = Extract<IMovement.IMass, { readonly bearing: Int32Array }>;

/** A post on one hinged foot with a sole and a ball beside it, whose root is not the link that stands. */
function createPostRig(height: number, mass: number): IAutoMovieRig {
  const under = (id: string, [from, to]: readonly [number, number]): NonNullable<IAutoMovieRig["sites"]>[number] => ({
    id, material: "surface",
    surface: { type: "patch", outline: [{ x: -0.1, z: from }, { x: 0.1, z: from }, { x: 0.1, z: to }, { x: -0.1, z: to }] },
    on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("x", 180) } },
  });
  const bar = (id: string, from: number, to: number, weight: number): ReturnType<typeof createBarLink> =>
    createBarLink({
      id, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.05, material: "surface", mass: weight, centre: 0.5, gyration: 0.3,
    });
  return {
    type: "rig", id: "post",
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("trunk", 0, height, 0.9 * mass), bar("foot", -0.1, 0, 0.1 * mass)],
    joints: [{
      id: "ankle", parent: "trunk", child: "foot", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 40 }, rest: 0 }] },
    }],
    sites: [under("sole", [-0.1, 0.1]), under("ball", [0.1, 0.2])],
  };
}

/**
 * The post stands for a second, its root carried by its mass or kept by a base.
 *
 * @param isTaken Whether a second relation takes the contact over in the middle.
 */
function standing(height: number, mass: number, isKept: boolean, isTaken: boolean = false): IAutoMovieStaging {
  return {
    ...TRIAL_SETTING, id: "standing", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("post", createPostRig(height, mass), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("middle", 0.5), momentAt("end", 1),
      ...(isTaken
        ? [
            meetAt("stands", spanOf(atMoment("begin"), atMoment("middle")), onBody("ground", "floor"), onBody("post", "sole")),
            meetAt("goes-on", spanOf(atMoment("middle")), onBody("ground", "floor"), onBody("post", "sole")),
          ]
        : [meetAt("stands", spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("post", "sole"))]),
      ...(isKept ? [keepRoot("post")] : []),
    ],
  };
}

/** What a solve in the middle hears after the mass was moved, and whether that moves the root. */
function inspect(staging: IAutoMovieStaging): {
  readonly isLed: boolean;
  readonly places: readonly AutoMovieKinematicsPoseSolve.IMassPlace[];
} {
  return onFirstWay(staging, (timed, first, step) => {
    const isLed: boolean = findLed(timed).some(({ body }) => body === POST);
    // A mass on a known way is moved only when it is asked for.
    const asked = isLed ? [] : [{ body: POST, interval: { start: 0, end: 1 }, isLed: false }];
    const { movement } = valueOf(moveMasses(timed, first, first.pieces, step, [], asked, ""));
    assert.ok(movement.masses.length > 0);
    return { isLed, places: valueOf(placeMasses(timed, movement, 0.5)) };
  });
}

/** What the pose of a target hears before any solve. */
function weigh(staging: IAutoMovieStaging, second: number): readonly AutoMovieKinematicsPoseSolve.IMassPlace[] {
  return onFirstWay(staging, (timed, first, step) => valueOf(weighTargets(timed, first, step, [second])).get(second)!);
}

/** Work on the first way of the post, in the step that moves it. */
function onFirstWay<Value>(staging: IAutoMovieStaging, work: (timed: ITimed, first: IMovement, step: number) => Value): Value {
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const timed: ITimed = valueOf(setTimes({ passes, ...declared, ways, state: { durations: [], limits: new Map(), wanted: [] } }));
  // The ground may have a step of its own before it.
  const step: number = timed.steps.findIndex(({ stretches }) => stretches.some((one) => one.body === POST));
  const first: IMovement = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
  return work(timed, first, step);
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
