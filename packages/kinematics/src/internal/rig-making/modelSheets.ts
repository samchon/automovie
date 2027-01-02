import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySheetMeshOperations,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClothProperties, AutoMoviePhysicsSheetMechanics } from "@automovie/physics";

import type { ILaidSheet } from "./ILaidSheet";
import type { ILimpPart } from "./ILimpPart";
import type { ILimpParts } from "./ILimpParts";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import type { ISheetHold } from "./ISheetHold";
import { carriedParts } from "./carriedParts";
import { limpParts } from "./limpParts";
import { looseId } from "./looseId";
import { partPlace } from "./partPlace";
import { readCarryingPoints } from "./readCarryingPoints";
import { rigFinding } from "./rigFinding";
import { rigLosses } from "./rigLosses";
import { rigProperty } from "./rigProperty";
import { sheetHold } from "./sheetHold";
import { siteId } from "./siteId";
import { uniformStrips } from "./uniformStrips";
import { weighsAtPlace } from "./weighsAtPlace";

/** The frame of a link in itself. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * Make a loose sheet of each limp part of a model.
 *
 * The part has one thin convex solid, or several that stand edge on edge as the pieces of a wall
 * or a dome do (`AutoMovieGeometrySheetMeshOperations.joinSheets`). Each of these solids is a part
 * of its own in the model. Their middle planes are laid out in the cells that
 * `AutoMoviePhysicsSheetMechanics.cellLength` gives for the measured hold (`sheetHold`) and loads.
 * With motion bounds for the scaled occurrence, Geometry measures the final triangles against the
 * diameter from Physics. The caller's nodal error must include seam and attachment errors.
 * Without those bounds the one-dimensional strip estimate applies to a rectangle at rest leaving one whole level
 * side at most 30 degrees upward, or no deeper than its bending length. The cell factor at large
 * depths is sampled. Physics marks each positive estimate with a warning. Further warnings name
 * holds outside the strip assumptions and loads concentrated at one place. The mesh
 * follows the straight holds (`AutoMovieGeometrySheetMeshOperations.layHeldSheet`), so the sheet
 * bends from their lines. The shape of the part is free of strain.
 *
 * A part is no sheet when it is thicker than half the length `(B / (ρ g))^(1/3)`, at which a sheet
 * of the stiffness `B` and the mass `ρ` for each area bends under its weight and what it carries.
 * It stays rigid and is named in a warning, and so is one whose solids make no one sheet or one
 * without a mass.
 *
 * The points at the sites that hold a sheet stay on the links of those sites. A site that
 * lies on a sheet and does not hold it follows the sheet. A model that is one sheet and
 * nothing else has no rigid rest to be fast to, so nothing is fixed and all its sites
 * follow the sheet.
 *
 * A part that lies on a sheet follows its nearest place with all its sites. It weighs and touches
 * there where it is stiff (`carriedParts`).
 *
 * @param riding The parts that ride each link.
 * @param sites The sites of the model, each on its link.
 * @param taken Ids of the links and the sites.
 */
export function modelSheets(
  source: IModelSource,
  tree: IModelTree,
  riding: ReadonlyMap<string, readonly string[]>,
  sites: readonly IAutoMovieRigSite[],
  taken: ReadonlySet<string>,
  report: IRigFinding[],
): ILimpParts<IAutoMovieRigLooseSheet> {
  const losses: [name: string, reason: string][] = [];
  const stated: ReadonlySet<string> = new Set(
    (source.statedRig?.loose ?? []).map((part) => part.id),
  );
  if (source.omitMass) return { parts: stated, sites, loose: [] };
  const toRoot = AutoMovieGeometryRigidTransform.prepareRelative(
    tree.frames.get(tree.root)!,
  );
  const pointToRoot = AutoMovieGeometryRigidTransform.prepareLocalPoint(
    tree.frames.get(tree.root)!,
  );
  const readPlace = partPlace.reader(source);
  const sheets: readonly ILaidSheet[] = limpParts(source, "sheet").flatMap(
    (limp): readonly ILaidSheet[] => {
      const { id: part, give } = limp;
      if (stated.has(part)) return [];
      const laid: ILaidSheet | string | null = lay(limp);
      if (laid === null) return [];
      if (typeof laid === "string") {
        losses.push([part, laid]);
        return [];
      }
      if (give.carries?.length)
        losses.push([part, "What lies on it follows its nearest place and weighs there. It touches others there as a ball of its least thickness. What has no solid bends with the sheet, and its weight is spread over the whole."]);
      return [laid];
    },
  );
  report.push(...rigLosses(losses));
  if (!sheets.length) return { parts: stated, sites, loose: [] };
  const parts = new Set<string>();
  for (const sheet of sheets)
    for (const part of sheet.members) parts.add(part);
  for (const part of stated) parts.add(part);
  const firm: boolean = sheets.length !== 1 || !isAlone(parts);
  const lying: readonly ILying[] = firm ? sheets.map((sheet) => ({
    sheet,
    held: new Set(sheet.give.held.map((id) => siteId(tree, id))),
  })) : [];
  /** The parts whose contacts lie at each site. */
  const touched: Map<string, string[]> = new Map();
  if (firm && sites.length) {
    const contacts = new Map<string, string>();
    for (const { id, part } of source.contacts) contacts.set(id, part);
    for (const [id, part] of contacts) {
      const site: string = siteId(tree, id);
      const own: string[] | undefined = touched.get(site);
      if (own === undefined) touched.set(site, [part]);
      else own.push(part);
    }
  }
  return {
    parts,
    sites: sites.map((site): IAutoMovieRigSite => {
      if (site.on.type !== "link") return site;
      const own = touched.get(site.id);
      const sheet = !firm ? sheets[0] : own && lying.find((one) =>
        !one.held.has(site.id) && own.some((part) => one.sheet.members.has(part)))?.sheet;
      if (sheet === undefined) return site;
      const { position, rotation } = placeOf(site.on.id, site.on.frame);
      return {
        ...site,
        on: {
          type: "loose",
          id: sheet.id,
          points: sheet.carrying(position),
          rotation,
        },
      };
    }),
    loose: sheets.map((sheet): IAutoMovieRigLooseSheet => {
      const { carries, density, give: { fabric, open } } = sheet;
      const rest = new Float64Array(3 * sheet.points.length);
      let offset = 0;
      for (const point of sheet.points) {
        rest[offset++] = point.x;
        rest[offset++] = point.y;
        rest[offset++] = point.z;
      }
      const thread = new Float64Array(sheet.triangles.length);
      let thickness = -Infinity;
      offset = 0;
      for (const { form, triangles } of sheet.pieces) {
        thickness = Math.max(thickness, form.thickness);
        const { x, y, z } = form.along;
        const end = offset + triangles.length;
        while (offset < end) {
          thread[offset++] = x;
          thread[offset++] = y;
          thread[offset++] = z;
        }
      }
      return {
        type: "sheet",
        id: sheet.id,
        rest,
        fixed: firm ? fixedBy(sheet) : [],
        material: sheet.material,
        parts: sheet.parts,
        ...(fabric.damping === undefined ? {} : { retardation: fabric.damping }),
        ...(open === undefined ? {} : { open }),
        ...(carries.length === 0 ? {} : { carries }),
        triangles: sheet.triangles,
        thickness,
        density,
        stretch: fabric.warp ?? null,
        across: fabric.weft ?? null,
        shear: fabric.shear ?? null,
        bend: fabric.bending,
        thread,
      };
    }),
  };

  /** Lay a part out, or say why it stays rigid. The answer is null when its fault is already reported. */
  function lay(
    { id: part, parts: own, give }: ILimpPart<"sheet">,
  ): ILaidSheet | string | null {
    const read = (result: IAutoMovieStagingResult<number>): number | null =>
      rigProperty(report, ["yields", own[0]!], result);
    // A diameter request uses the largest original panel for its position
    // allowance. A triangle crossing the join can also cross a tangent break.
    const { accuracy } = give;
    const strips = own.length > 1 ? uniformStrips(source, own) : null;
    const solids: readonly IAutoMoviePhysicalShape[] = accuracy === undefined && strips ? [strips] : own.flatMap(
      (one) => source.solids[one] ?? [],
    );
    const bare: number = weigh(own);
    const [solid] = solids;
    if (solid === undefined) return "A limp part without a solid stays rigid.";
    if (bare <= 0) return "A limp part without a mass stays rigid.";
    // A wall that goes round has pieces through which its first thread runs. There the next axis is taken.
    const threads: readonly ("x" | "y" | "z")[] = solids.length === 1 && !strips
      ? [give.along]
      : [
          give.along,
          ...(["x", "y", "z"] as const).filter((axis) => axis !== give.along),
        ];
    const formOf = (one: IAutoMoviePhysicalShape): AutoMovieGeometrySheetMeshOperations.ISheetForm | null => {
      const transform: IAutoMovieRigidTransform = toRoot(one.transform);
      for (const thread of threads) {
        const panel = AutoMovieGeometrySheetMeshOperations.sheetForm(
          { ...one, transform },
          AutoMovieGeometryQuaternion.rotateVector(transform.rotation, {
            x: Number(thread === "x"),
            y: Number(thread === "y"),
            z: Number(thread === "z"),
          }),
        );
        if (panel !== null) return panel;
      }
      return null;
    };
    const forms: AutoMovieGeometrySheetMeshOperations.ISheetForm[] = [];
    for (const one of solids) {
      const panel = formOf(one);
      if (panel === null) return "A limp part without a plane in which its first thread runs stays rigid.";
      forms.push(panel);
    }
    // What the sheet carries also contributes to its bending load.
    const members = new Set(own);
    const lying = (give.carries ?? []).filter((one) => !members.has(one));
    const placed: string[] = [];
    let carried = 0;
    let distributed = 0;
    for (const one of lying) {
      members.add(one);
      const weight = source.masses[one] ?? 0;
      if (weighsAtPlace(source, one, readPlace)) {
        carried += weight;
        if (accuracy === undefined) placed.push(one);
      } else distributed += weight;
    }
    const mass = bare + distributed;
    const sitesHeld: readonly IHeldPlace[] = isAlone(members) ? [] :
      give.held.flatMap(heldPlaces);
    // A continuous hem spans the whole blank even when its seams split the mesh.
    const places = forms.length === 1 || strips ? joinHem(sitesHeld) : sitesHeld;
    const hold: ISheetHold | null = holdOn(
      forms.length === 1 ? forms[0]! : strips ? formOf(strips) : null,
      places, mass, accuracy === undefined ? placed : null,
    );
    const sizing = AutoMoviePhysicsSheetMechanics.cellLength({
      bend: give.fabric.bending,
      mass,
      carried,
      forms,
      gravity: AutoMovieGeometryGravity.STANDARD,
      ...(accuracy === undefined ? {} : { accuracy }),
      ...(hold === null ? {} : {
        hold: {
          width: hold.width,
          breadth: hold.breadth,
          ...(hold.start !== undefined && { start: hold.start }),
          ...(hold.centre !== undefined && { centre: hold.centre }),
          ...(hold.depth !== undefined && { depth: hold.depth }),
        },
      }),
    });
    const cell = read(sizing);
    if (cell === null) return null;
    // A short cell can still be representable when the bending length overflows.
    // Ask for the separate property only then, to keep its own diagnostic.
    const bends = sizing.bendingLength ?? read(AutoMoviePhysicsClothProperties.bendingLength({
      density: (mass + carried) / forms.reduce((sum, one) => sum + one.area, 0),
      gravity: AutoMovieGeometryGravity.STANDARD,
      bending: give.fabric.bending,
    }));
    if (bends === null) return null;
    if (forms.some((one) => one.thickness > bends / 2))
      return "A limp part that is thicker than half the length at which it bends under its own weight stays rigid.";
    const laid = AutoMovieGeometrySheetMeshOperations.layHeldSheet(
      forms, cell, places.map(({ corners }) => corners),
      accuracy === undefined ? undefined : "diameter",
    );
    if (laid === "capacity") {
      report.push(rigFinding({
        kind: "undecided",
        segments: ["yields", own[0]!, "accuracy"],
        value: cell,
        expected: "A reference mesh representable with the available indices and coordinates",
        reason: `A triangle diameter of ${cell} m exceeds the mesh resolution. The part stays rigid.`,
        fix: "Supply tighter verified motion bounds or reduce the nodal error.",
      }));
      return null;
    }
    if (laid === null)
      return "A limp part whose solids do not stand edge on edge as one sheet stays rigid.";
    if (accuracy !== undefined && (laid.diameter === undefined || laid.diameter > cell))
      report.push(rigFinding({
        kind: "undecided",
        segments: ["yields", own[0]!, "accuracy"],
        value: laid.diameter ?? null,
        expected: `A reference triangle diameter of at most ${cell} m`,
        reason: "The laid triangles do not establish the declared position bound over the motion.",
        fix: "Check the seams, holds and motion bounds for the final scaled sheet.",
      }));
    const { points, pieces, held } = laid;
    const triangles = new Uint32Array(pieces.reduce((sum, piece) => sum + piece.triangles.length, 0));
    let offset = 0;
    for (const piece of pieces) {
      triangles.set(piece.triangles, offset);
      offset += piece.triangles.length;
    }
    const carrying = readCarryingPoints(points, triangles);
    const { carries, spread } = carriedParts(
      source, lying, (place) => carrying(pointToRoot(place)), readPlace,
    );
    const density: number | null = read(
      AutoMoviePhysicsSheetMechanics.density({ mass: bare, spread, points, triangles }),
    );
    if (density === null) return null;
    if (accuracy === undefined && (hold === null || bends < hold.derivedFrom))
      report.push(rigFinding({
        kind: "undecided",
        severity: "warning",
        segments: ["yields", own[0]!],
        value: hold?.width ?? null,
        expected: "A rectangle that leaves one whole level side at most 30 degrees upward, or is no deeper than its bending length",
        reason: hold === null
          ? "How hard the sheet pulls at what holds it is not known, so nothing bounds how far its bends there can miss."
          : hold.derivedFrom < Infinity
          ? `The sheet leaves its hold more than 30 degrees upward and is ${hold.derivedFrom} m deep, more than the ${bends} m at which it bends under its own weight. So nothing bounds how far its bends miss.`
          : "The sheet is no rectangle that one whole level side holds, so nothing bounds how far its bends at the hold miss.",
        fix: "Nothing, where its exact form does not matter. Let a rectangle hang down from one whole level side where it does.",
      }));
    if (accuracy === undefined && carried > 0)
      report.push(rigFinding({
        kind: "undecided",
        severity: "warning",
        segments: ["yields", own[0]!],
        value: carried,
        expected: "No kilograms that weigh at one place of the sheet",
        reason: `The weight of these parts gathers at one place each: ${placed.join(", ")}. How far the bends of the sheet around it miss is only an estimate.`,
        fix: "Nothing, where the exact form of the sheet does not matter. Take the part off the sheet, or leave its solid out so that its weight is spread, where it does.",
      }));
    return {
      part,
      parts: own,
      members,
      id: looseId(part, taken),
      give,
      points,
      pieces,
      triangles,
      carrying,
      holds: places.map(({ link }, index) => ({ link, points: held[index]! })),
      density,
      carries,
      material: solid.material,
    };
  }

  /** The mass of some parts together, kilograms. */
  function weigh(some: readonly string[]): number {
    return some.reduce((sum, one) => sum + (source.masses[one] ?? 0), 0);
  }

  /** The points of a sheet that its sites hold, by the link of the site. The first one keeps a point. */
  function fixedBy(
    { holds }: ILaidSheet,
  ): readonly IAutoMovieRigLooseMatter.IFixed[] {
    const seen: Set<number> = new Set();
    const fixed: Map<string, number[]> = new Map();
    for (const { link, points } of holds) {
      const own: number[] = fixed.get(link) ?? [];
      for (const point of points) {
        if (seen.has(point)) continue;
        seen.add(point);
        own.push(point);
      }
      if (own.length > 0) fixed.set(link, own);
    }
    return [...fixed].map(([link, own]) => ({
      link,
      points: Uint32Array.from(own),
    }));
  }

  /** Where a site holds a sheet, or nothing for one on no link. */
  function heldPlaces(id: string): readonly IHeldPlace[] {
    const own: string = siteId(tree, id);
    const site: IAutoMovieRigSite | undefined = sites.find((one) => one.id === own);
    // A joint whose contact is a bare point has no site. Its link is the same frame.
    const link: string = site?.on.type === "link" ? site.on.id : id;
    if (!tree.frames.has(link)) return [];
    const toSheet = AutoMovieGeometryRigidTransform.preparePoint(
      placeOf(link, site?.on.type === "link" ? site.on.frame : STILL),
    );
    return [{ site: own, link, corners: cornersOf(site).map(toSheet), patch: site?.surface.type === "patch" }];
  }

  /**
   * Measure the one hold that bears a whole sheet at rest. The answer is null where its tension is not known: between
   * several holds, over several panels and at a hold that `sheetHold` cannot measure.
   */
  function holdOn(
    form: AutoMovieGeometrySheetMeshOperations.ISheetForm | null,
    places: readonly IHeldPlace[],
    spread: number,
    placed: readonly string[] | null,
  ): ISheetHold | null {
    if (form === null) return null;
    // A site that is named twice is one hold.
    const [place] = places;
    if (places.some(({ site }) => site !== place!.site)) return null;
    return sheetHold(
      form,
      place?.corners ?? [],
      place?.patch ?? false,
      AutoMovieGeometryQuaternion.rotateVector(toRoot(STILL).rotation, { x: 0, y: 1, z: 0 }),
      placed === null ? null : {
        spread,
        placed: placed.map((part) => {
          const point = readPlace(part);
          return { mass: source.masses[part] ?? 0, place: point === null ? null : pointToRoot(point) };
        }),
      },
    );
  }

  /** Whether the model has nothing rigid beside some parts and those of its stated rig. */
  function isAlone(parts: ReadonlySet<string>): boolean {
    if (tree.joints.length) return false;
    for (const group of riding.values())
      for (const part of group)
        if (!parts.has(part) && !stated.has(part) &&
          !((source.masses[part] ?? 0) <= 0 && (source.solids[part] ?? []).length === 0)) return false;
    return true;
  }

  /** A frame of a link in the root. */
  function placeOf(
    link: string,
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    return AutoMovieGeometryRigidTransform.prepareCompose(toRoot(tree.frames.get(link)!))(
      frame,
    );
  }
}

/** What a site is asked of each sheet. */
interface ILying {
  readonly sheet: ILaidSheet;

  /** The sites that hold it. */
  readonly held: ReadonlySet<string>;
}

/** A place at which a site holds a sheet. */
interface IHeldPlace {
  /** Id of the site. */
  readonly site: string;

  /** The link to which the points stay fast. */
  readonly link: string;

  /** The corners of the surface of the site in the frame of the root. */
  readonly corners: readonly IAutoMovieVector3[];

  /** Whether the corners go around a patch. */
  readonly patch: boolean;
}

/** A straight hem split among sites of the same rigid link still holds one continuous line. */
function joinHem(places: readonly IHeldPlace[]): readonly IHeldPlace[] {
  const first = places[0];
  if (!first || places.length < 2 || places.some(({ link, patch, corners }) =>
    link !== first.link || patch || corners.length !== 2)) return places;
  const origin = first.corners[0]!;
  const axes = ["x", "y", "z"] as const;
  const axis = axes.find((name) => origin[name] !== first.corners[1]![name]);
  if (!axis) return places;
  // Exact agreement in the two other coordinates avoids bridging a gap or
  // flattening a bend. A rotated or curved line keeps its original sites.
  const segments: { from: IAutoMovieVector3; to: IAutoMovieVector3 }[] = [];
  for (const { corners } of places) {
    if (corners.some((point) => axes.some((name) => name !== axis && point[name] !== origin[name])))
      return places;
    const a = corners[0]!;
    const b = corners[1]!;
    if (a[axis] === b[axis]) return places;
    segments.push(a[axis] < b[axis] ? { from: a, to: b } : { from: b, to: a });
  }
  segments.sort((a, b) => a.from[axis] - b.from[axis]);
  let end = segments[0]!.to;
  for (let i = 1; i < segments.length; ++i) {
    const { from, to } = segments[i]!;
    if (from[axis] !== end[axis]) return places;
    end = to;
  }
  return [{ ...first, corners: [segments[0]!.from, end] }];
}

/** The corners of the surface of a site in its frame. */
function cornersOf(
  site: IAutoMovieRigSite | undefined,
): readonly IAutoMovieVector3[] {
  if (site?.surface.type === "line") return site.surface.points;
  if (site?.surface.type === "patch")
    return site.surface.outline.map((
    { x, z },
  ) => ({ x, y: 0, z }));
  return [{ x: 0, y: 0, z: 0 }];
}
