import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";
import type {
  IAutoMovieRigLoose,
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseJoints,
} from "@automovie/interface";

import type { IReadingRemedy } from "./IReadingRemedy";
import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";
import { checkPanels } from "./checkPanels";
import { checkSheetMatter } from "./checkSheetMatter";
import { measureLoose } from "./measureLoose";
import { refuseMaterial } from "./refuseMaterial";
import { refuseName } from "./refuseName";

/**
 * Test the loose parts of a rig: their numbers, their elements and what they are fixed to.
 *
 * @returns Their mass, kilograms. Loose joints weigh nothing beside their links.
 */
export function checkRigLoose(
  layout: IRigLayout,
  report: IReadingReport,
): number {
  const { rig, names } = layout;
  const loose: readonly IAutoMovieRigLoose[] = rig.loose ?? [];
  const held: Map<string, string> = new Map<string, string>();
  let mass: number = 0;
  loose.forEach((part, index: number): void => {
    const segments: ReadingPath = ["loose", index];
    if (part.type === "joints") checkJoints(part, segments);
    else mass += checkMatter(part, segments);
  });
  const below: readonly (readonly number[])[] = loose.map(
    (part): readonly number[] => (part.type === "sheet"
      ? (part.over ?? []).flatMap((id): readonly number[] => {
          const found = names.frames.get(id);
          return found?.kind === "loose" ? [found.index] : [];
        })
      : []),
  );
  const rings: readonly number[] = Dependency.couple(below);
  below.forEach((sheets: readonly number[], index: number): void => {
    if (sheets.some((sheet: number): boolean => rings[sheet] === rings[index]))
      refuse("cycle", ["loose", index, "over"], loose[index]!.id, "A sheet that lies on one side of each other", `"${loose[index]!.id}" lies over itself, directly or through others.`, "Name only the sheets below it.");
  });
  return mass;

  function checkJoints(
    { id, joints }: IAutoMovieRigLooseJoints,
    segments: ReadingPath,
  ): void {
    if (joints.length === 0)
      refuse("missing", [...segments, "joints"], id, "A joint at least", `"${id}" has no joint.`, "Name one, or remove the part.");
    joints.forEach((joint: string, index: number): void => {
      const place: ReadingPath = [...segments, "joints", index];
      const first: string | undefined = held.get(joint);
      if (names.coordinates.get(joint)?.kind !== "joint")
        refuseName(report, place, joint, "a joint", Array.from(names.coordinates).flatMap((
          [name, { kind }],
        ): readonly string[] => (kind === "joint" ? [name] : [])));
      else if (first !== undefined)
        refuse("duplicate", place, joint, "A joint that no other loose part has", `"${first}" already lets "${joint}" swing.`, "Name it once.");
      held.set(joint, first ?? id);
    });
  }

  function checkMatter(part: Matter, segments: ReadingPath): number {
    const { id, rest, fixed, material, yields, breaks } = part;
    const before: number = report.errors.length;
    const count: number = rest.length / 3;
    if (rest.length === 0 || rest.length % 3 !== 0)
      refuse("range", [...segments, "rest"], rest.length, "Three numbers for each point, and one point at least", `The list has ${rest.length} numbers.`, "State whole points.");
    if (names.materials.has(material) === false)
      refuseMaterial(layout, report, [...segments, "material"], material);
    checkNumber(report, [...segments, "damping"], part.damping, { least: 0 });
    checkNumber(report, [...segments, "retardation"], part.retardation, {
      least: 0,
      unit: "s",
    });
    checkNumber(report, [...segments, "yields"], yields, { above: 0 });
    checkNumber(report, [...segments, "breaks"], breaks, { above: 0 });
    if (yields !== undefined && breaks !== undefined && yields >= breaks)
      refuse("conflict", [...segments, "yields"], yields, `A strain below ${breaks}`, `"${id}" parts before it yields.`, "Leave yields out, or state a smaller one.");
    if (part.begin !== undefined && part.begin.length !== rest.length)
      refuse("range", [...segments, "begin"], part.begin.length, `${rest.length} numbers, as many as "rest" has`, `The list has ${part.begin.length} numbers.`, "State where each point begins, or leave the list out.", { at: [...segments, "begin"], note: `"${id}" begins at rest.` });
    checkWeaker(part, segments, count);
    checkKind(part, segments);
    const seen: Set<number> = new Set<number>();
    fixed.forEach(({ link, points, at }, index: number): void => {
      const place: ReadingPath = [...segments, "fixed", index];
      if (names.frames.get(link)?.kind !== "link")
        refuseName(report, [...place, "link"], link, "a link", rig.links.map((
          one,
        ): string => one.id));
      if (at !== undefined && at.length !== 3 * points.length)
        refuse("range", [...place, "at"], at.length, `${3 * points.length} numbers, a place for each point`, `The list has ${at.length} numbers.`, "State x, y and z for each of its points.");
      const sound: readonly number[] = Array.from(points.keys()).filter((
        number: number,
      ): boolean =>
        points[number]! < count && seen.has(points[number]!) === false && points.indexOf(points[number]!) === number);
      const remedy: IReadingRemedy = sound.length === 0 ? { at: place, note: "Nothing is fixed by this entry." } : {
        at: place,
        to: {
          link, points: Uint32Array.from(sound, (number: number): number => points[number]!),
          ...(at?.length === 3 * points.length ? { at: Float64Array.from(sound.flatMap((
            number: number,
          ): readonly number[] => Array.from(at.subarray(3 * number, 3 * number + 3)))) } : {}),
        },
        note: "Its other points are fixed without this one.",
      };
      points.forEach((point: number, number: number): void => {
        if (point >= count)
          refuse("range", [...place, "points", number], point, `A number below ${count}`, `"${id}" has ${count} points.`, "Name a point of the part.", remedy);
        if (seen.has(point))
          refuse("duplicate", [...place, "points", number], point, "Each point once", `Point ${point} is fixed twice.`, "Fix it to one link.", remedy);
        seen.add(point);
      });
    });
    if (report.errors.length > before) return 0;
    const mass: number = measureLoose(report, segments, part);
    if (part.type === "sheet" && report.errors.length === before)
      checkSheetMatter(report, segments, part);
    return mass;
  }

  /** Test the lines on which a part is weaker than its matter. */
  function checkWeaker(
    { id, weaker }: Matter,
    segments: ReadingPath,
    count: number,
  ): void {
    weaker?.forEach(({ points, breaks }, index: number): void => {
      const place: ReadingPath = [...segments, "weaker", index];
      checkNumber(report, [...place, "breaks"], breaks, { above: 0 });
      const wrong: number = points.findIndex(
        (point: number): boolean => point >= count,
      );
      if (wrong >= 0)
        refuse("range", [...place, "points", wrong], points[wrong]!, `A number below ${count}`, `"${id}" has ${count} points.`, "Name a point of the part.", { at: place, note: "It is as strong there as its matter." });
    });
  }

  /** Test the factors on the numbers of a cord along it. */
  function checkVaries(
    { id, rest, varies }: IAutoMovieRigLooseCord,
    segments: ReadingPath,
  ): void {
    for (const field of ["radius", "density", "stretch", "bend", "twist"] as const) {
      const factors: Float64Array | undefined = varies?.[field];
      if (factors === undefined) continue;
      const place: ReadingPath = [...segments, "varies", field];
      if (3 * factors.length !== rest.length)
        refuse("range", place, factors.length, `${rest.length / 3} factors, one for each point`, `The list has ${factors.length} factors.`, "State a factor for each point.", { at: place, note: `"${id}" has one ${field} along its whole length.` });
      const wrong: number = factors.findIndex(
        (factor: number): boolean =>
          field === "bend" || field === "twist" ? factor < 0 : factor <= 0,
      );
      if (wrong >= 0 && 3 * factors.length === rest.length)
        refuse("range", [...place, wrong], factors[wrong]!, field === "bend" || field === "twist" ? "A factor of 0 or more" : "A factor above 0", `The factor at point ${wrong} of "${id}" is ${factors[wrong]!}.`, "State the share of the number that holds there.", { at: place, note: `"${id}" has one ${field} along its whole length.` });
    }
  }

  function checkKind(part: Matter, segments: ReadingPath): void {
    checkNumber(report, [...segments, "density"], part.density, { above: 0 });
    if (part.type === "volume") {
      checkNumber(report, [...segments, "stiffness"], part.stiffness, {
        above: 0,
        unit: "Pa",
      });
      checkNumber(report, [...segments, "contraction"], part.contraction, {
        least: 0,
        most: 0.5,
      });
      return;
    }
    checkNumber(report, [...segments, "stretch"], part.stretch ?? undefined, {
      above: 0,
    });
    checkNumber(report, [...segments, "bend"], part.bend, { least: 0 });
    if (part.type === "cord") {
      checkNumber(report, [...segments, "radius"], part.radius, {
        above: 0,
        unit: "m",
      });
      checkNumber(report, [...segments, "twist"], part.twist, { least: 0 });
      checkNumber(report, [...segments, "flat", "bend"], part.flat?.bend, {
        least: 0,
      });
      checkVaries(part, segments);
      return;
    }
    checkNumber(report, [...segments, "open"], part.open, {
      least: 0,
      below: 1,
    });
    checkNumber(report, [...segments, "thickness"], part.thickness, {
      above: 0,
      unit: "m",
    });
    checkNumber(report, [...segments, "across"], part.across ?? undefined, {
      above: 0,
    });
    checkNumber(report, [...segments, "shear"], part.shear ?? undefined, {
      least: 0,
    });
    checkNumber(report, [...segments, "face"], part.face, { least: 0 });
    checkPanels(report, segments, part);
    part.over?.forEach((id: string, index: number): void => {
      const found = names.frames.get(id);
      if (found?.kind !== "loose" || loose[found.index]!.type !== "sheet")
        refuseName(report, [...segments, "over", index], id, "a loose sheet", loose.flatMap((
          one,
        ): readonly string[] => (one.type === "sheet" && one.id !== part.id ? [one.id] : [])));
    });
  }

  function refuse(
    kind: "range" | "missing" | "duplicate" | "conflict" | "cycle",
    segments: ReadingPath,
    value: string | number,
    expected: string,
    reason: string,
    fix: string,
    remedy?: IReadingRemedy,
  ): void {
    addFinding(report, {
      kind,
      segments,
      value,
      expected,
      reason,
      fix,
      ...(remedy === undefined ? {} : { remedy }),
    });
  }
}

/** What a loose part made of points states, for each kind of it. */
type Matter = Exclude<IAutoMovieRigLoose, IAutoMovieRigLooseJoints>;
