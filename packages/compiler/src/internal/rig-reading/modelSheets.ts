import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILaidSheet } from "./ILaidSheet";
import type { ILimpPart } from "./ILimpPart";
import type { ILimpParts } from "./ILimpParts";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import type { ISheetForm } from "./ISheetForm";
import { carryingPoints } from "./carryingPoints";
import { heldPoints } from "./heldPoints";
import { joinSheets } from "./joinSheets";
import { limpParts } from "./limpParts";
import { linkParts } from "./linkParts";
import { looseId } from "./looseId";
import { partPlace } from "./partPlace";
import { rigLosses } from "./rigLosses";
import { sheetForm } from "./sheetForm";
import { sheetMesh } from "./sheetMesh";
import { siteId } from "./siteId";

/** The frame of a link in itself. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * Make a loose sheet of each limp part of a model.
 *
 * The part has one thin convex solid, or several that stand edge on edge as the pieces of a wall
 * or a dome do (`joinSheets`). Each of these solids is a part of its own in the model. Their middle planes are laid out in cells of half the length
 * `(B / (ρ g))^(1/3)`, at which a sheet of the stiffness `B` and the mass `ρ` for each area
 * bends under its own weight. A fold has two cells then, and the shape of the part is free of
 * strain. A part that is thicker than one cell is no sheet. It stays rigid and is named in a
 * warning, and so is one whose solids make no one sheet or one without a mass.
 *
 * The points at the sites that hold a sheet stay on the links of those sites. A site that
 * lies on a sheet and does not hold it follows the sheet. A model that is one sheet and
 * nothing else has no rigid rest to be fast to, so nothing is fixed and all its sites
 * follow the sheet.
 *
 * A part that lies on a sheet follows its nearest place with all its sites, and its weight is
 * spread over the sheet.
 *
 * @param sites The sites of the model, each on its link.
 * @param taken Ids of the links and the sites.
 */
export function modelSheets(
  source: IModelSource,
  tree: IModelTree,
  sites: readonly IAutoMovieRigSite[],
  taken: ReadonlySet<string>,
  report: IRigFinding[],
): ILimpParts<IAutoMovieRigLooseSheet> {
  const losses: [name: string, reason: string][] = [];
  const stated: ReadonlySet<string> = new Set(
    (source.statedRig?.loose ?? []).map((part) => part.id),
  );
  const toRoot = AutoMovieGeometryRigidTransform.prepareRelative(
    tree.frames.get(tree.root)!,
  );
  const pointToRoot = AutoMovieGeometryRigidTransform.prepareLocalPoint(
    tree.frames.get(tree.root)!,
  );
  const sheets: readonly ILaidSheet[] = limpParts(source, "sheet").flatMap(
    (limp): readonly ILaidSheet[] => {
      const { id: part, give } = limp;
      if (stated.has(part)) return [];
      const laid: ILaidSheet | string = lay(limp);
      if (typeof laid === "string") {
        losses.push([part, laid]);
        return [];
      }
      if (give.carries?.length)
        losses.push([part, "What lies on it follows its nearest place, touches nothing by itself, and its weight is spread over the whole."]);
      return [laid];
    },
  );
  report.push(...rigLosses(losses));
  const parts: ReadonlySet<string> = new Set([
    ...sheets.flatMap((sheet) => [...sheet.parts, ...carriedBy(sheet)]),
    ...stated,
  ]);
  const firm: boolean = tree.joints.length > 0 || sheets.length !== 1 || [...linkParts(source, tree).values()].flat().some(
    (part) => !parts.has(part) && ((source.masses[part] ?? 0) > 0 || (source.solids[part] ?? []).length > 0),
  );
  const carriers: ReadonlyMap<string, string> = new Map(
    source.contacts.map((contact) => [contact.id, contact.part]),
  );
  return {
    parts,
    sites: sites.map((site): IAutoMovieRigSite => {
      const lies = (sheet: ILaidSheet): boolean => {
        const holds: boolean = sheet.give.held.some(
          (id) => siteId(tree, id) === site.id,
        );
        return !firm || (!holds && [...carriers].some(([id, part]) =>
          (sheet.parts.includes(part) || carriedBy(sheet).includes(part)) && siteId(tree, id) === site.id));
      };
      const sheet: ILaidSheet | undefined = sheets.find(lies);
      if (sheet === undefined || site.on.type !== "link") return site;
      const { position, rotation } = placeOf(site.on.id, site.on.frame);
      return {
        ...site,
        on: {
          type: "loose",
          id: sheet.id,
          points: carryingPoints(sheet.points, sheet.triangles, position),
          rotation,
        },
      };
    }),
    loose: sheets.map((sheet): IAutoMovieRigLooseSheet => {
      const { fabric, open } = sheet.give;
      const carries: readonly string[] = carriedBy(sheet);
      return {
        type: "sheet",
        id: sheet.id,
        rest: Float64Array.from(sheet.points.flatMap((point) => AutoMovieGeometryVector3.toTuple(point))),
        fixed: firm ? fixedBy(sheet) : [],
        material: sheet.material,
        parts: sheet.parts,
        ...(fabric.damping === undefined ? {} : { retardation: fabric.damping }),
        ...(open === undefined ? {} : { open }),
        ...(carries.length === 0 ? {} : { carries: carries.flatMap((part): readonly IAutoMovieRigLooseMatter.ICarried[] => {
          const place: IAutoMovieVector3 | null = partPlace(source, part);
          return place === null
            ? []
            : [{
                part,
                points: carryingPoints(sheet.points, sheet.triangles, pointToRoot(place)),
                ...((source.solids[part] ?? []).length > 0 ? {} : { bends: true }),
              }];
        }) }),
        triangles: sheet.triangles,
        thickness: Math.max(...sheet.pieces.map(({ form }) => form.thickness)),
        density: sheet.mass / areaOf(sheet),
        stretch: fabric.warp ?? null,
        across: fabric.weft ?? null,
        shear: fabric.shear ?? null,
        bend: fabric.bending,
        thread: Float64Array.from(sheet.pieces.flatMap(({ form, triangles }) =>
          Array.from({ length: triangles.length / 3 }, () => AutoMovieGeometryVector3.toTuple(form.along)).flat())),
      };
    }),
  };

  /** Lay a part out, or say why it stays rigid. */
  function lay({ id: part, parts: own, give }: ILimpPart<"sheet">): ILaidSheet | string {
    const solids: readonly IAutoMoviePhysicalShape[] = own.flatMap((one) => source.solids[one] ?? []);
    const bare: number = weigh(own);
    const [solid] = solids;
    if (solid === undefined) return "A limp part without a solid stays rigid.";
    if (bare <= 0) return "A limp part without a mass stays rigid.";
    const mass: number = bare + weigh(carriedBy({ parts: own, give }));
    // A wall that goes round has pieces through which its first thread runs. There the next axis is taken.
    const threads: readonly ("x" | "y" | "z")[] = solids.length === 1
      ? [give.along]
      : [give.along, ...(["x", "y", "z"] as const).filter((axis) => axis !== give.along)];
    const forms: readonly ISheetForm[] = solids.flatMap((one): readonly ISheetForm[] => {
      const transform: IAutoMovieRigidTransform = toRoot(one.transform);
      for (const thread of threads) {
        const form: ISheetForm | null = sheetForm({ ...one, transform }, AutoMovieGeometryQuaternion.rotateVector(
          transform.rotation,
          { x: Number(thread === "x"), y: Number(thread === "y"), z: Number(thread === "z") },
        ));
        if (form !== null) return [form];
      }
      return [];
    });
    const [form] = forms;
    if (form === undefined || forms.length < solids.length)
      return "A limp part without a plane in which its first thread runs stays rigid.";
    const area: number = forms.reduce((sum, one) => sum + one.area, 0);
    const weight: number = (mass / area) * AutoMovieGeometryGravity.STANDARD;
    const cell: number = AutoMovieGeometryMath.pow(give.fabric.bending / weight, 1 / 3) /
      2;
    if (forms.some((one) => one.thickness > cell))
      return "A limp part that is thicker than half the length at which it bends under its own weight stays rigid.";
    const laid: Pick<ILaidSheet, "points" | "pieces"> | null = forms.length === 1
      ? layFlat(form, cell)
      : joinSheets(forms, cell);
    if (laid === null)
      return "A limp part whose solids do not stand edge on edge as one sheet stays rigid.";
    return {
      part,
      parts: own,
      id: looseId(part, taken),
      give,
      ...laid,
      triangles: Uint32Array.from(laid.pieces.flatMap(({ triangles }) => [...triangles])),
      mass,
      material: solid.material,
    };
  }

  /** The mass of some parts together, kilograms. */
  function weigh(some: readonly string[]): number {
    return some.reduce((sum, one) => sum + (source.masses[one] ?? 0), 0);
  }

  /** The points of a sheet that its sites hold, by the link of the site. The first one keeps a point. */
  function fixedBy(
    sheet: ILaidSheet,
  ): readonly IAutoMovieRigLooseMatter.IFixed[] {
    const seen: Set<number> = new Set();
    const fixed: Map<string, number[]> = new Map();
    for (const id of sheet.give.held) {
      const site: IAutoMovieRigSite | undefined = sites.find(
        (one) => one.id === siteId(tree, id),
      );
      // A joint whose contact is a bare point has no site. Its link is the same frame.
      const link: string = site?.on.type === "link" ? site.on.id : id;
      if (!tree.frames.has(link)) continue;
      const toSheet = AutoMovieGeometryRigidTransform.preparePoint(
        placeOf(link, site?.on.type === "link" ? site.on.frame : STILL),
      );
      const own: number[] = fixed.get(link) ?? [];
      for (const point of heldPoints(sheet, cornersOf(site).map(toSheet))) {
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

/** The other parts that lie on a sheet. */
function carriedBy({ parts, give }: Pick<ILaidSheet, "give" | "parts">): readonly string[] {
  return (give.carries ?? []).filter((part) => !parts.includes(part));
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

/** Lay one flat piece out in the frame of the root. */
function layFlat(form: ISheetForm, cell: number): Pick<ILaidSheet, "points" | "pieces"> {
  const { points, triangles } = sheetMesh(form, cell);
  return {
    points: points.map(({ x, z }) => AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.addScaled(form.origin, form.along, x),
      form.across,
      z,
    )),
    pieces: [{ form, triangles }],
  };
}

/** The area that the triangles cover. The rows of a round sheet cut its corners off, and its mass is kept. */
function areaOf({ points, triangles }: ILaidSheet): number {
  let twice: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const a: IAutoMovieVector3 = points[triangles[first]!]!;
    const [b, c] = [1, 2].map((corner) =>
      AutoMovieGeometryVector3.subtract(points[triangles[first + corner]!]!, a));
    twice += AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(b!, c!));
  }
  return twice / 2;
}
