import { AutoMovieGeometryMath as GeometryMath, AutoMovieGeometryVector3 as Vector } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStaging,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { askBalance } from "../internal/test/trial/askBalance";
import { atMoment } from "../internal/test/trial/atMoment";
import { bendSeatedLeg } from "../internal/test/trial/bendSeatedLeg";
import { createHorseWalk } from "../internal/test/trial/createHorseWalk";
import { createPersonWalk } from "../internal/test/trial/createPersonWalk";
import { createTrialReader } from "../internal/test/trial/createTrialReader";
import type { ITrialReader } from "../internal/test/trial/ITrialReader";
import { listWeights } from "../internal/test/trial/listWeights";
import { measureOverhang } from "../internal/test/trial/measureOverhang";
import { momentAt } from "../internal/test/trial/momentAt";
import { readWalkFigures } from "../internal/test/trial/readWalkFigures";
import { spanOf } from "../internal/test/trial/spanOf";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../internal/test/trial/TRIAL_WORLD";
import { within } from "../internal/test/trial/within";

interface IStand extends IAutoMovieMotionInterval {
  readonly name: string;
  readonly site: string;
  readonly middle: IAutoMovieVector3;
  readonly second: number;
  readonly slip: number;
  readonly gap: number;
}

/** Keep the worst sample of every contact even if the first one misses. */
function stands(reader: ITrialReader, body: string): IStand[] {
  return reader.compiled.motion.relations.map(({ statement, interval: { start, end }, a }) => {
    const name: string = statement.path.at(-1)!;
    const site: string = body === "horse" ? name.replace(/(Before|Stands|After)$/, "Hoof") : name.replace(/(Before|After)$/, "");
    const point = (second: number): IAutoMovieVector3 => reader.frame(body, site, second).position;
    const middle: IAutoMovieVector3 = point((start + end) / 2);
    const samples = [start, ...within(start, end, 40)].map((second) => {
      const place: IAutoMovieVector3 = point(second);
      const gap: number = body === "person" && a.type === "fixed"
        ? Vector.distance(place, a.body === -1 ? a.transform.position : Vector.add(reader.frame("ground", null, second).position, a.transform.position))
        : Math.abs(place.y);
      return { second, slip: Vector.distance(place, middle), gap };
    });
    const worst = samples.reduce((one, two) => one.slip < two.slip ? two : one);
    return { name, site, start, end, middle, ...worst };
  });
}

/** A common translation cancels out of the difference of two planted sites. */
function relative(reader: ITrialReader, one: IStand, others: readonly IStand[]): readonly number[] {
  return others.filter((two) => two !== one && two.start <= one.second && one.second < two.end).map((two) => {
    const between = (second: number): IAutoMovieVector3 =>
      Vector.subtract(reader.frame("person", one.site, second).position, reader.frame("person", two.site, second).position);
    return Vector.distance(between(one.second), between((Math.max(one.start, two.start) + Math.min(one.end, two.end)) / 2));
  });
}

function missed(reader: ITrialReader): readonly (readonly (string | number | null | undefined)[])[] {
  return reader.compiled.report.statements.flatMap(({ statement, answers }) =>
    answers.flatMap(({ part, outcome, worst }) => outcome.type === "met" ? [] : [[
      statement.path.at(-1), part, outcome.type, worst, "remains" in outcome ? outcome.remains.value : null,
    ]]));
}

describe("Walking with a declared support", (): void => {
  for (const [stature, mass] of [[1.75, 70], [1.55, 52]] as const)
    for (const variant of ["base", "bare"] as const)
      test(`a planted foot keeps its position and bears the moving mass at ${stature} m with ${variant}`, (): void => {
        const reader: ITrialReader = createTrialReader({ ...createPersonWalk(stature, mass, variant), report: ["corrections"] });
        const contacts: IStand[] = stands(reader, "person");
        const allowed: number = reader.staging.tolerance.distance;
        const { motion, report } = reader.compiled;
        const person = motion.bodies.find(({ id }) => id === "person")!;
        const curves = [...person.coordinates, ...person.placements.flatMap((place) =>
          place.type === "free" ? [place.place, place.attitude] : [])];
        const knots = [...new Set(curves.flatMap((index) => Array.from(motion.curves[index]?.times ?? [])))].sort((a, b) => a - b);
        // Compare the same pressure samples within a single piece and across a join.
        const height = (at: number): number => reader.mass(["person"], at).y;
        const support = within(0, reader.end, 200).map((second) => {
          const distance = Math.min(...knots.map((at) => Math.abs(second - at)));
          const upAt = (step: number): number =>
            (height(second + step) - 2 * height(second) + height(second - step)) / (step * step) - reader.staging.gravity.y;
          return {
            second, excess: measureOverhang(reader, ["person"], second), up: upAt(0.005),
            withinPiece: distance < 1e-6 ? null : upAt(Math.min(0.0025, distance / 2)), crosses: distance < 0.005,
          };
        });
        const worst = support.reduce((one, two) => one.excess < two.excess ? two : one);
        const { second, up } = worst;
        const windows = [false, true].map((crosses) => {
          const group = support.filter((sample) => sample.crosses === crosses);
          const outside = group.filter(({ excess }) => excess > 0.02);
          return {
            crosses, count: group.length, outside: outside.length,
            pulling: group.filter(({ up }) => up <= 0).length,
            pullingWithin: group.filter(({ withinPiece }) => withinPiece !== null && withinPiece <= 0).length,
            pushingOutside: outside.filter(({ up }) => up > 0).length,
            worst: outside.sort((a, b) => b.excess - a.excess)[0],
          };
        });
        const ranges = [0, ...within(0, reader.end, 100), reader.end].flatMap((at) =>
          person.rig.coordinates.flatMap(({ of, axis, least, most }) => {
            const name: string = `${of}.${axis}`;
            const value: number = reader.value("person", name, at);
            return value >= least - 1e-6 && value <= most + 1e-6 ? [] : [[name, at, value, least, most]];
          }));
        const answers = missed(reader);
        const furthest = contacts.reduce((one, two) => one.slip < two.slip ? two : one);
        const side: string = furthest.name.startsWith("left") ? "left" : "right";
        const joints = ["Hip.x", "Knee.bend", "Ankle.lift", "Ball.lift"].map((name) => {
          const joint: string = side + name;
          const axis: number = person.rig.coordinates.findIndex(({ of, axis }) => `${of}.${axis}` === joint);
          const times: number[] = Array.from(motion.curves[person.coordinates[axis]!]?.times ?? []);
          const { least, most } = person.rig.coordinates[axis]!;
          return [joint, least, most, ...[
            ...times.filter((at) => at < furthest.second).slice(-1), furthest.second,
            ...times.filter((at) => at > furthest.second).slice(0, 1),
          ].map((at) => [
            at, reader.value("person", joint, at), reader.rate("person", joint, at, "left"),
            reader.rate("person", joint, at, "right"), reader.frame("person", furthest.site, at).position,
          ])];
        });
        const slips = contacts.map((one) => [
          one.name, one.start, one.end, one.second, one.slip, one.gap, one.middle.y,
          reader.relations(one.second), relative(reader, one, contacts),
        ]);
        // A missed key cannot be repaired by subdividing the piece on either side.
        const planted = contacts.filter(({ slip }) => slip > allowed).map(({ site, name, start, end, middle }) => {
          const samples = [start, ...knots.filter((at) => start < at && at < end), end].map((at) => {
            const position = reader.frame("person", site, at).position;
            return { at, slip: Vector.distance(position, middle), y: position.y };
          });
          const opponents = report.statements.filter(({ statement }) => statement.path.at(-1) === name)
            .flatMap(({ answers }) => answers.flatMap(({ outcome, worst }) =>
              "against" in outcome && worst !== null && start <= worst && worst <= end
                ? outcome.against.map((one) => one.type === "limit" ? one.part : one.statement.path.at(-1))
                : []));
          return {
            name, start, end, missed: samples.filter(({ slip }) => slip > allowed).length,
            worst: samples.reduce((one, two) => one.slip < two.slip ? two : one), opponents: [...new Set(opponents)],
          };
        });
        // An error in the distance between two contacts survives any common rigid motion.
        const contactChecks = contacts.map(({ name, site, start, end, middle }, index) => {
          const { a } = motion.relations[index]!;
          assert.equal(a.type, "fixed");
          const origin = reader.frame("ground", null, start).position;
          const target = a.body === -1 ? a.transform.position : Vector.add(origin, a.transform.position);
          const chain = site.startsWith("left") ? "left" : "right";
          const points = [start, ...knots.filter((at) => start < at && at < end), end];
          const sample = (at: number) => {
            const point = reader.frame("person", site, at).position;
            const thigh = reader.frame("person", chain + "Thigh", at).position;
            const separation = contacts.reduce((max, other, j) => {
              const next = motion.relations[j]!.a;
              if (j === index || at < other.start || at > other.end || next.type !== "fixed") return max;
              const dist = Vector.distance(point, reader.frame("person", other.site, at).position);
              return Math.max(max, Math.abs(dist - Vector.distance(target, next.body === -1 ? next.transform.position : Vector.add(origin, next.transform.position))));
            }, 0);
            return {
              at, gap: Vector.distance(point, target), y: Math.abs(point.y - target.y),
              slip: Vector.distance(point, middle), separation, reach: Vector.distance(thigh, target),
            };
          };
          const key = points.map(sample);
          const all = [...key, ...within(start, end, 40).map(sample)];
          const peak = (axis: keyof ReturnType<typeof sample>) =>
            all.reduce((one, two) => one[axis] < two[axis] ? two : one)[axis];
          const atKey = key.reduce((one, two) => one.gap < two.gap ? two : one);
          // Sum the lengths from the hip to the foot frame, allowing even a fully extended joint.
          const along = site.endsWith("Toes") ? 0.48 * 0.152 : 0.25 * 0.152;
          const down = site.endsWith("Toes") ? 0.027 : 0.039;
          const length = stature * (0.245 + 0.246 + Math.sqrt(along * along + down * down) +
            (site.endsWith("Toes") ? 0.012 : 0));
          return { name, start, atKey, gap: peak("gap"), y: peak("y"), separation: peak("separation"),
            excessReach: peak("reach") - length,
            targetFromHip: Vector.subtract(target, reader.frame("person", chain + "Thigh", atKey.at).position),
            root: reader.frame("person", null, atKey.at).position };
        });
        // The same finite difference as the trial, split between translation and the offset from it.
        const accelerations = windows.flatMap(({ worst: failing }) => {
          if (failing === undefined) return [];
          const step = 0.005;
          const at = Math.min(Math.max(failing.second, step), reader.end - step);
          const measured = (read: (second: number) => IAutoMovieVector3) => {
            const here = read(at);
            const left = Vector.scale(Vector.subtract(here, read(at - step)), 1 / step);
            const right = Vector.scale(Vector.subtract(read(at + step), here), 1 / step);
            return { here, left, right, acceleration: Vector.scale(Vector.subtract(right, left), 1 / step) };
          };
          const root = measured((second) => reader.frame("person", null, second).position);
          const centre = measured((second) => reader.mass(["person"], second));
          return [{ at, root, centre, offset: Vector.subtract(centre.acceleration, root.acceleration) }];
        });
        // Compare the same two phases across body sizes. Include the signed
        // reaction so a small denominator cannot masquerade as a large shift.
        const phaseLoads = [support[27]!, support[78]!].map((sample) => {
          const { second } = sample;
          const step = 0.005;
          const weights = (at: number) => listWeights(reader.staging, ["person"], (body, link) => reader.frame(body, link, at));
          const before = weights(second - step);
          const after = weights(second + step);
          let force = 0;
          let x = 0;
          let z = 0;
          weights(second).forEach(({ mass, centre }, index) => {
            const acceleration = (axis: "x" | "y" | "z") =>
              (before[index]!.centre[axis] - 2 * centre[axis] + after[index]!.centre[axis]) / (step * step);
            const up = mass * (acceleration("y") - reader.staging.gravity.y);
            force += up;
            x += up * centre.x - mass * acceleration("x") * centre.y;
            z += up * centre.z - mass * acceleration("z") * centre.y;
          });
          return { ...sample, force, x: x / force, z: z / force, contacts: reader.relations(second) };
        });
        const { speed } = readWalkFigures(stature);
        const travel = [0, ...contacts.filter(({ site }) => site.endsWith("Toes")).map(({ end }) => end)]
          .sort((a, b) => a - b).map((at) => {
            const step = at === 0 ? 0.0001 : -0.0001;
            const centre = reader.mass(["person"], at);
            const velocity = Vector.scale(Vector.subtract(reader.mass(["person"], at + step), centre), 1 / step);
            return { at, velocity, advance: centre.z - at * speed, rootLead: reader.frame("person", null, at).position.z - at * speed };
          });
        const evidence: string = JSON.stringify({
          phaseLoads, travel, speed,
          slips, joints, windows, planted, contactChecks, accelerations, worst, up, standing: reader.relations(second), unsupported: support.filter(({ excess }) => excess > 0.02).length,
          missed: answers.length, answers: answers.slice(0, 15), rounds: report.rounds, limits: report.limits.length, ranges,
          findings: reader.findings, warnings: reader.warnings.length,
        });
        assert.ok(
          contacts.length === 11 && contacts.every(({ slip, middle }) => slip <= allowed && Math.abs(middle.y) <= allowed) &&
          support.every(({ excess, up }) => excess <= 0.02 && up > 0) && ranges.length === 0 && reader.findings.length === 0 &&
          report.statements.filter(({ statement }) => reader.statements.get(statement.path.at(-1)!)?.type === "relation" ||
            statement.path.at(-1) === "balanced").every(({ answers }) => answers.length > 0 && answers.every(({ outcome }) => outcome.type === "met")),
          evidence,
        );
      });

  for (const fixed of [false, true]) test(fixed
    ? "direct forward poses at toe release place all three sites without a solve"
    : "the three contacts at toe release admit distinct supported poses at the declared hip height", (): void => {
    const results = [];
    for (const [h, mass] of [[1.75, 70], [1.55, 52]] as const) {
      const walk = createPersonWalk(h, mass, "bare");
      const { period, speed } = readWalkFigures(h);
      const cycle = walk.statements.find((one) => one.type === "cycle")!;
      const contacts = [...cycle.members.flatMap(({ statements }) => statements), ...walk.statements]
        .filter((one) => one.type === "relation")
        .filter(({ id }) => ["leftHeel", "leftToes", "rightToesBefore"].includes(id))
        .map((one) => ({ ...one, during: spanOf(atMoment("begin")) }));
      assert.equal(contacts.length, 3);
      const mark = (id: string): IAutoMovieVector3 => {
        const { a } = contacts.find((one) => one.id === id)!;
        assert.equal(a.type, "offset");
        return a.by.position;
      };
      // At 12% of the cycle the leading foot is flat and the rear toes are just leaving.
      const root = { x: 0, y: 0.48 * h, z: 0.12 * period * speed };
      const front = bendSeatedLeg(h, root.y - 0.039 * h, mark("leftHeel").z + 0.25 * 0.152 * h - root.z);
      for (const lift of [25, 60]) {
        // Rotate the ankle-to-ball offset about the ball. The forefoot stays flat.
        const angle: number = GeometryMath.radians(lift);
        const cos = GeometryMath.cos(angle);
        const sin = GeometryMath.sin(angle);
        const along: number = 0.48 * 0.152 * h;
        const down: number = 0.027 * h;
        const height: number = 0.012 * h + down * cos + along * sin;
        const ahead: number = mark("rightToesBefore").z - root.z + down * sin - along * cos;
        const back = bendSeatedLeg(h, root.y - height, ahead);
        const values = [
          { of: "leftHip", axis: "x", value: front.hip },
          { of: "leftKnee", axis: "bend", value: front.knee },
          { of: "leftAnkle", axis: "lift", value: front.ankle },
          { of: "rightHip", axis: "x", value: back.hip },
          { of: "rightKnee", axis: "bend", value: back.knee },
          { of: "rightAnkle", axis: "lift", value: back.ankle - lift },
          { of: "rightBall", axis: "lift", value: lift },
        ] satisfies IAutoMovieStagingValue[];
        const reader = createTrialReader({
          ...walk, end: atMoment("end"),
          bodies: walk.bodies.map((body) => body.id !== "person" ? body : {
            ...body, ...(fixed ? { fixed: true } : {}),
            start: { in: TRIAL_WORLD, place: { position: root, rotation: TRIAL_ORIGIN.rotation }, values },
          }),
          // With no wishes or relations, only forward playback places the three sites.
          statements: [momentAt("begin", 0), momentAt("end", 1), ...(fixed ? [] : [...contacts, askBalance("person")])],
        });
        const gaps = contacts.map(({ id }) =>
          Vector.distance(mark(id), reader.frame("person", id.replace(/Before$/, ""), 0.5).position));
        const change = Math.max(...values.map(({ of, axis, value }) =>
          Math.abs(reader.value("person", of + "." + axis, 0.5) - value)));
        const shift = Vector.distance(reader.frame("person", null, 0.5).position, root);
        if (fixed) assert.equal(reader.compiled.motion.relations.length, 0);
        results.push({ h, lift, gaps, change, shift, excess: fixed ? null : measureOverhang(reader, ["person"], 0.5),
          missed: missed(reader), findings: reader.findings });
      }
    }
    assert.ok(results.every(({ gaps, change, shift, excess, missed, findings }) =>
      gaps.every((gap) => gap < 1e-8) && change < 1e-8 && shift < 1e-8 &&
      (fixed ? excess === null : excess !== null && excess <= 0.02) &&
      missed.length === 0 && findings.length === 0), JSON.stringify(results));
  });

  for (const [withers, period] of [[1.655, 0.904], [1.42, 0.837]] as const)
    test(`a swinging joint returns to its keyed fold between two supports at ${withers} m`, (): void => {
      const results = (["both", "before", "after", "neither", "bare"] as const).map((phase) => {
        const original: IAutoMovieStaging = createHorseWalk(withers, phase === "bare" ? "bare" : "base");
        const reader: ITrialReader = createTrialReader({
          ...original, report: ["corrections"],
          statements: original.statements
            .filter(({ id }) => id !== "rightForeBefore" || (phase !== "neither" && phase !== "after"))
            .map((one) => one.type === "cycle" && (phase === "before" || phase === "neither")
              ? { ...one, members: one.members.filter(({ statements }) => statements.every(({ id }) => id !== "rightForeStands")) }
              : one),
        });
        const site: string = "rightForeCarpus.fold";
        const value = (second: number): number => reader.value("horse", site, second);
        const { motion, report } = reader.compiled;
        const horse = motion.bodies.find(({ id }) => id === "horse")!;
        const axis: number = horse.rig.coordinates.findIndex(({ of, axis }) => `${of}.${axis}` === site);
        const curve = motion.curves[horse.coordinates[axis]!];
        const knots = Array.from(curve?.times ?? []).filter((second) => second >= 0.09 * period && second <= 0.51 * period)
          .map((second) => [second, value(second), reader.rate("horse", site, second, "left"), reader.rate("horse", site, second, "right")]);
        const peak = within(0.097 * period, 0.5 * period, 100).map((second) => ({ second, fold: value(second) }))
          .reduce((one, two) => one.fold < two.fold ? two : one);
        const correction = report.corrections?.filter(({ coordinate }) => coordinate?.of === "rightForeCarpus")
          .map((one) => [one.interval.start, one.interval.end, one.most.value, one.worst,
            one.for.map((other) => other.type === "statement" ? other.statement.path.at(-1) : other.part)]);
        const contacts: IStand[] = stands(reader, "horse");
        const held: boolean = contacts.every(({ slip, middle }) =>
          slip <= reader.staging.tolerance.distance && Math.abs(middle.y) <= reader.staging.tolerance.distance);
        return {
          phase, peak, held, knots, correction, count: contacts.length,
          findings: reader.findings, warnings: reader.warnings.length, missed: missed(reader).slice(0, 6),
        };
      });
      assert.ok(results.every(({ phase, peak, count, held, findings }) =>
        (phase === "bare" || Math.abs(peak.fold - 68.7) <= 5.7) &&
        (phase !== "both" && phase !== "bare" || (count === 8 && held && findings.length === 0)),
      ), JSON.stringify(results));
    });
});
