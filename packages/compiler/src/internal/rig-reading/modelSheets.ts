import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieModelYieldSheet,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILaidSheet } from "./ILaidSheet";
import type { ILimpParts } from "./ILimpParts";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import type { ISheetForm } from "./ISheetForm";
import { carryingPoints } from "./carryingPoints";
import { linkParts } from "./linkParts";
import { looseId } from "./looseId";
import { partPlace } from "./partPlace";
import { rigLosses } from "./rigLosses";
import { sheetForm } from "./sheetForm";
import { sheetMesh } from "./sheetMesh";
import { siteId } from "./siteId";
import { touchedPoints } from "./touchedPoints";

/** The frame of a link in itself. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * Make a loose sheet of each limp part of a model.
 *
 * The part has one thin convex solid, whose middle plane is laid out in cells of half the
 * length `(B / (ρ g))^(1/3)`, at which a sheet of the stiffness `B` and the mass `ρ` for
 * each area bends under its own weight. A fold has two cells then. A part that is thicker
 * than one cell is no sheet. It stays rigid and is named in a warning, and so is one of
 * several solids or without a mass.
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
  const sheets: readonly ILaidSheet[] = Object.entries(source.yields).flatMap(
    ([part, give]): readonly ILaidSheet[] => {
      if (give.type !== "sheet" || stated.has(part)) return [];
      const laid: ILaidSheet | string = lay(part, give);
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
    ...sheets.flatMap(({ give, part }) => [part, ...(give.carries ?? [])]),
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
          (part === sheet.part || sheet.give.carries?.includes(part)) && siteId(tree, id) === site.id));
      };
      const sheet: ILaidSheet | undefined = sheets.find(lies);
      if (sheet === undefined || site.on.type !== "link") return site;
      const { position, rotation } = placeOf(site.on.id, site.on.frame);
      return {
        ...site,
        on: {
          type: "loose",
          id: sheet.id,
          points: carryingPoints(
            sheet.points,
            sheet.triangles,
            flat(sheet.form, position),
          ),
          rotation,
        },
      };
    }),
    loose: sheets.map((sheet): IAutoMovieRigLooseSheet => {
      const { fabric, open, carries = [] } = sheet.give;
      const { along } = sheet.form;
      const count: number = sheet.triangles.length / 3;
      return {
        type: "sheet",
        id: sheet.id,
        rest: Float64Array.from(
          sheet.points.flatMap((point) =>
            AutoMovieGeometryVector3.toTuple(solidly(sheet.form, point)),
          ),
        ),
        fixed: firm ? fixedBy(sheet) : [],
        material: sheet.material,
        ...(fabric.damping === undefined ? {} : { retardation: fabric.damping }),
        ...(open === undefined ? {} : { open }),
        ...(carries.length === 0 ? {} : { carries: carries.flatMap((part): readonly IAutoMovieRigLooseMatter.ICarried[] => {
          const place: IAutoMovieVector3 | null = partPlace(source, part);
          return place === null
            ? []
            : [{ part, points: carryingPoints(sheet.points, sheet.triangles, flat(sheet.form, pointToRoot(place))) }];
        }) }),
        triangles: sheet.triangles,
        thickness: sheet.form.thickness,
        density: sheet.mass / areaOf(sheet),
        stretch: fabric.warp ?? null,
        across: fabric.weft ?? null,
        shear: fabric.shear ?? null,
        bend: fabric.bending,
        thread: Float64Array.from(
          Array.from({ length: count }, () => AutoMovieGeometryVector3.toTuple(along)).flat(),
        ),
      };
    }),
  };

  /** Lay a part out, or say why it stays rigid. */
  function lay(
    part: string,
    give: IAutoMovieModelYieldSheet,
  ): ILaidSheet | string {
    const solids: readonly IAutoMovieRigSolid[] = source.solids[part] ?? [];
    const own: number = source.masses[part] ?? 0;
    const [solid] = source.solids[part] ?? [];
    if (solid === undefined || solids.length !== 1)
      return "A limp part that is not one convex solid stays rigid.";
    if (own <= 0) return "A limp part without a mass stays rigid.";
    const mass: number = (give.carries ?? []).reduce(
      (sum, one) => sum + (source.masses[one] ?? 0),
      own,
    );
    const transform: IAutoMovieRigidTransform = toRoot(solid.transform);
    const thread: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      transform.rotation,
      {
        x: Number(give.along === "x"),
        y: Number(give.along === "y"),
        z: Number(give.along === "z"),
      },
    );
    const form: ISheetForm | null = sheetForm({ ...solid, transform }, thread);
    if (form === null)
      return "A limp part without a plane in which its first thread runs stays rigid.";
    const weight: number = (mass /
      form.area) *
      AutoMovieGeometryGravity.STANDARD;
    const cell: number = AutoMovieGeometryMath.pow(give.fabric.bending / weight, 1 / 3) /
      2;
    if (form.thickness > cell)
      return "A limp part that is thicker than half the length at which it bends under its own weight stays rigid.";
    return {
      part,
      id: looseId(part, taken),
      give,
      form,
      ...sheetMesh(form, cell),
      mass,
      material: solid.material,
    };
  }

  /** The points of a sheet that its sites hold, by the link of the site. The first one keeps a point. */
  function fixedBy(
    { give, form, points, triangles }: ILaidSheet,
  ): readonly IAutoMovieRigLooseMatter.IFixed[] {
    const seen: Set<number> = new Set();
    const fixed: Map<string, number[]> = new Map();
    for (const id of give.held) {
      const site: IAutoMovieRigSite | undefined = sites.find(
        (one) => one.id === siteId(tree, id),
      );
      // A joint whose contact is a bare point has no site. Its link is the same frame.
      const link: string = site?.on.type === "link" ? site.on.id : id;
      if (!tree.frames.has(link)) continue;
      const toSheet = AutoMovieGeometryRigidTransform.preparePoint(
        placeOf(link, site?.on.type === "link" ? site.on.frame : STILL),
      );
      const shape: readonly IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D()(
        cornersOf(site).map((corner) => flat(form, toSheet(corner))),
      );
      const own: number[] = fixed.get(link) ?? [];
      for (const point of touchedPoints(points, triangles, shape)) {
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

/** Where a point lies in the plane of a sheet when it is brought there squarely. */
function flat(
  { along, across }: ISheetForm,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: AutoMovieGeometryVector3.dot(along, point),
    y: 0,
    z: AutoMovieGeometryVector3.dot(across, point),
  };
}

/** A point of the plane of a sheet in the frame of the root. */
function solidly(
  { origin, along, across }: ISheetForm,
  { x, z }: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.addScaled(
    AutoMovieGeometryVector3.addScaled(origin, along, x),
    across,
    z,
  );
}

/** The area that the triangles cover. The rows of a round sheet cut its corners off, and its mass is kept. */
function areaOf({ points, triangles }: ILaidSheet): number {
  let twice: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const [a, b, c] = [
      points[triangles[first]!]!,
      points[triangles[first + 1]!]!,
      points[triangles[first + 2]!]!,
    ];
    twice += Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x));
  }
  return twice / 2;
}
