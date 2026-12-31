import {
  AutoMovieGeometryDependency,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieRigLoose,
  IAutoMovieRigLooseJoints,
} from "@automovie/interface";

import { checkPanels } from "./checkPanels";
import { checkPointsOnLoose } from "./checkPointsOnLoose";
import { checkSheetMatter } from "./checkSheetMatter";
import { measureLoose } from "./measureLoose";
import { refuseMaterial } from "./refuseMaterial";

/**
 * Test the loose parts of a rig: their numbers, their elements and what they are fixed to.
 *
 * @returns Their mass with what they carry, kilograms. Loose joints weigh nothing beside their links.
 */
export function checkRigLoose(
  layout: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
): number {
  const { rig, names } = layout;
  const loose: readonly IAutoMovieRigLoose[] = rig.loose ?? [];
  const held: Map<string, string> = new Map<string, string>();
  let mass: number = 0;
  loose.forEach((part, index: number): void => {
    const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = ["loose", index];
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
  const rings: readonly number[] = AutoMovieGeometryDependency.couple(below);
  below.forEach((sheets: readonly number[], index: number): void => {
    if (sheets.some((sheet: number): boolean => rings[sheet] === rings[index]))
      refuse("cycle", ["loose", index, "over"], loose[index]!.id, "A sheet that lies on one side of each other", `"${loose[index]!.id}" lies over itself, directly or through others.`, "Name only the sheets below it.");
  });
  return mass;

  function checkJoints(
    { id, joints }: IAutoMovieRigLooseJoints,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): void {
    if (joints.length === 0)
      refuse("missing", [...segments, "joints"], id, "A joint at least", `"${id}" has no joint.`, "Name one, or remove the part.");
    joints.forEach((joint: string, index: number): void => {
      const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "joints", index];
      const first: string | undefined = held.get(joint);
      if (names.coordinates.get(joint)?.kind !== "joint")
        AutoMovieGeometryRigReadingOperations.refuseName(report, place, joint, "a joint", Array.from(names.coordinates).flatMap((
          [name, { kind }],
        ): readonly string[] => (kind === "joint" ? [name] : [])));
      else if (first !== undefined)
        refuse("duplicate", place, joint, "A joint that no other loose part has", `"${first}" already lets "${joint}" swing.`, "Name it once.");
      held.set(joint, first ?? id);
    });
  }

  function checkMatter(part: Matter, segments: AutoMovieGeometryRigReadingOperations.ReadingPath): number {
    const { id, rest, fixed, material, yields, breaks } = part;
    const before: number = report.errors.length;
    const count: number = rest.length / 3;
    if (rest.length === 0 || rest.length % 3 !== 0)
      refuse("range", [...segments, "rest"], rest.length, "Three numbers for each point, and one point at least", `The list has ${rest.length} numbers.`, "State whole points.");
    if (names.materials.has(material) === false)
      refuseMaterial(layout, report, [...segments, "material"], material);
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "damping"], part.damping, {
      least: 0,
    });
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "lag"], part.lag, {
      above: 0,
      unit: "s",
    });
    AutoMovieGeometryRigReadingOperations.checkNumber(
      report,
      [...segments, "retardation"],
      part.retardation,
      {
        least: 0,
        unit: "s",
      },
    );
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "yields"], yields, { above: 0 });
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "breaks"], breaks, { above: 0 });
    if (yields !== undefined && breaks !== undefined && yields >= breaks)
      refuse("conflict", [...segments, "yields"], yields, `A strain below ${breaks}`, `"${id}" parts before it yields.`, "Leave yields out, or state a smaller one.");
    if (part.begin !== undefined && part.begin.length !== rest.length)
      refuse("range", [...segments, "begin"], part.begin.length, `${rest.length} numbers, as many as "rest" has`, `The list has ${part.begin.length} numbers.`, "State where each point begins, or leave the list out.", { at: [...segments, "begin"], note: `"${id}" begins at rest.` });
    checkWeaker(part, segments, count);
    part.carries?.forEach((carried, index: number): void => {
      const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "carries", index];
      checkPointsOnLoose(report, place, carried.points, count);
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...place, "mass"], carried.mass, {
        above: 0,
        unit: "kg",
      });
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...place, "reach"], carried.reach, {
        above: 0,
        unit: "m",
      });
    });
    checkKind(part, segments);
    const seen: Set<number> = new Set<number>();
    fixed.forEach(({ link, points, at }, index: number): void => {
      const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "fixed", index];
      if (names.frames.get(link)?.kind !== "link")
        AutoMovieGeometryRigReadingOperations.refuseName(report, [...place, "link"], link, "a link", rig.links.map((
          one,
        ): string => one.id));
      if (at !== undefined && at.length !== 3 * points.length)
        refuse("range", [...place, "at"], at.length, `${3 * points.length} numbers, a place for each point`, `The list has ${at.length} numbers.`, "State x, y and z for each of its points.");
      let remedy: AutoMovieGeometryRigReadingOperations.IReadingRemedy | undefined;
      points.forEach((point: number, number: number): void => {
        const duplicate = seen.has(point);
        if (!remedy && (point >= count || duplicate)) {
          // All earlier points in this entry are valid and already in seen.
          const sound = Array.from({ length: number }, (_, i) => i);
          const suffix = new Set<number>();
          for (let i = number + 1; i < points.length; ++i) {
            const next = points[i]!;
            if (next >= count || seen.has(next) || suffix.has(next)) continue;
            suffix.add(next);
            sound.push(i);
          }
          if (!sound.length) remedy = { at: place, note: "Nothing is fixed by this entry." };
          else {
            const positions = at?.length === 3 * points.length ? new Float64Array(3 * sound.length) : undefined;
            if (positions && at)
              sound.forEach((i, j) => positions.set(at.subarray(3 * i, 3 * i + 3), 3 * j));
            remedy = {
              at: place,
              to: { link, points: Uint32Array.from(sound, (i) => points[i]!), ...(positions && { at: positions }) },
              note: "Its other points are fixed without this one.",
            };
          }
        }
        if (point >= count)
          refuse("range", [...place, "points", number], point, `A number below ${count}`, `"${id}" has ${count} points.`, "Name a point of the part.", remedy);
        if (duplicate)
          refuse("duplicate", [...place, "points", number], point, "Each point once", `Point ${point} is fixed twice.`, "Fix it to one link.", remedy);
        seen.add(point);
      });
    });
    if (report.errors.length > before) return 0;
    const mass: number = measureLoose(report, segments, part);
    if (part.type === "sheet" && report.errors.length === before)
      checkSheetMatter(report, segments, part);
    return (part.carries ?? []).reduce(
      (sum: number, carried): number => sum + (carried.mass ?? 0),
      mass,
    );
  }

  /** Test the lines on which a part is weaker than its matter. */
  function checkWeaker(
    { id, weaker }: Matter,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    count: number,
  ): void {
    weaker?.forEach(({ points, breaks }, index: number): void => {
      const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "weaker", index];
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...place, "breaks"], breaks, { above: 0 });
      const wrong: number = points.findIndex(
        (point: number): boolean => point >= count,
      );
      if (wrong >= 0)
        refuse("range", [...place, "points", wrong], points[wrong]!, `A number below ${count}`, `"${id}" has ${count} points.`, "Name a point of the part.", { at: place, note: "It is as strong there as its matter." });
    });
  }

  function checkKind(part: Matter, segments: AutoMovieGeometryRigReadingOperations.ReadingPath): void {
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "density"], part.density, {
      above: 0,
    });
    if (part.type === "volume") {
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "stiffness"], part.stiffness, {
        above: 0,
        unit: "Pa",
      });
      AutoMovieGeometryRigReadingOperations.checkNumber(
        report,
        [...segments, "contraction"],
        part.contraction,
        {
          least: 0,
          most: 0.5,
        },
      );
      return;
    }
    AutoMovieGeometryRigReadingOperations.checkNumber(
      report,
      [...segments, "stretch"],
      part.stretch ?? undefined,
      {
        above: 0,
      },
    );
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "bend"], part.bend, { least: 0 });
    if (part.type === "cord") {
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "radius"], part.radius, {
        above: 0,
        unit: "m",
      });
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "twist"], part.twist, {
        least: 0,
      });
      AutoMovieGeometryRigReadingOperations.checkNumber(
        report,
        [...segments, "flat", "bend"],
        part.flat?.bend,
        {
          least: 0,
        },
      );
      AutoMovieGeometryRigReadingOperations.checkNumber(
        report,
        [...segments, "flat", "thickness"],
        part.flat?.thickness,
        {
          above: 0,
          unit: "m",
        },
      );
      const contactRadius: number = part.flat?.thickness !== undefined
        ? part.flat.thickness / 2
        : part.radius;
      // A radius outside its own domain is reported above and bounds no guide.
      const radiusAbove: number = contactRadius > 0 && contactRadius < Infinity
        ? contactRadius
        : 0;
      part.guides?.forEach((guide, index: number): void => {
        const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "guides", index];
        if (names.frames.get(guide.link)?.kind !== "link")
          AutoMovieGeometryRigReadingOperations.refuseName(
            report,
            [...place, "link"],
            guide.link,
            "a link",
            rig.links.map((one): string => one.id),
          );
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...place, "center", "x"], guide.center.x, {
          unit: "m",
        });
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...place, "center", "y"], guide.center.y, {
          unit: "m",
        });
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...place, "center", "z"], guide.center.z, {
          unit: "m",
        });
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...place, "radius"], guide.radius, {
          above: radiusAbove,
          unit: "m",
        });
        if (guide.axis !== null)
          AutoMovieGeometryRigReadingOperations.checkDirection(report, [...place, "axis"], guide.axis, false);
        if (guide.side !== null)
          AutoMovieGeometryRigReadingOperations.checkDirection(report, [...place, "side"], guide.side, false);
        if (guide.drive !== undefined) {
          AutoMovieGeometryRigReadingOperations.checkNumber(
            report,
            [...place, "drive", "friction"],
            guide.drive.friction,
            { least: 0 },
          );
          if (guide.drive.sliding !== undefined)
            AutoMovieGeometryRigReadingOperations.checkNumber(
              report,
              [...place, "drive", "sliding"],
              guide.drive.sliding,
              {
                least: 0,
                ...(guide.drive.friction >= 0 && guide.drive.friction < Infinity
                  ? { most: guide.drive.friction }
                  : {}),
              },
            );
        }
      });
      return;
    }
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "open"], part.open, {
      least: 0,
      below: 1,
    });
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "thickness"], part.thickness, {
      above: 0,
      unit: "m",
    });
    AutoMovieGeometryRigReadingOperations.checkNumber(
      report,
      [...segments, "across"],
      part.across ?? undefined,
      {
        above: 0,
      },
    );
    AutoMovieGeometryRigReadingOperations.checkNumber(
      report,
      [...segments, "shear"],
      part.shear ?? undefined,
      {
        least: 0,
      },
    );
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "face"], part.face, { least: 0 });
    checkPanels(report, segments, part);
    part.over?.forEach((id: string, index: number): void => {
      const found = names.frames.get(id);
      if (found?.kind !== "loose" || loose[found.index]!.type !== "sheet")
        AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "over", index], id, "a loose sheet", loose.flatMap((
          one,
        ): readonly string[] => (one.type === "sheet" && one.id !== part.id ? [one.id] : [])));
    });
  }

  function refuse(
    kind: "range" | "missing" | "duplicate" | "conflict" | "cycle",
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    value: string | number,
    expected: string,
    reason: string,
    fix: string,
    remedy?: AutoMovieGeometryRigReadingOperations.IReadingRemedy,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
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
