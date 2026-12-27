import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySheetMeshOperations,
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
import { AutoMoviePhysicsSheetMechanics } from "@automovie/physics";

import type { ILaidSheet } from "./ILaidSheet";
import type { ILimpPart } from "./ILimpPart";
import type { ILimpParts } from "./ILimpParts";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { carriedParts } from "./carriedParts";
import { limpParts } from "./limpParts";
import { looseId } from "./looseId";
import { rigLosses } from "./rigLosses";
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
 * or a dome do (`AutoMovieGeometrySheetMeshOperations.joinSheets`). Each of these solids is a part of its own in the model. Their middle planes are laid out in cells of half the length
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
        losses.push([part, "What lies on it follows its nearest place and weighs there. It touches others there as a ball of its least thickness. What has no solid bends with the sheet, and its weight is spread over the whole."]);
      return [laid];
    },
  );
  report.push(...rigLosses(losses));
  if (!sheets.length) return { parts: stated, sites, loose: [] };
  const parts: ReadonlySet<string> = new Set([
    ...sheets.flatMap((sheet) => [...sheet.parts, ...carriedBy(sheet)]),
    ...stated,
  ]);
  const firm: boolean = tree.joints.length > 0 || sheets.length !== 1 || [...riding.values()].flat().some(
    (part) => !parts.has(part) && ((source.masses[part] ?? 0) > 0 || (source.solids[part] ?? []).length > 0),
  );
  const lying: readonly ILying[] = sheets.map((sheet) => ({
    sheet,
    parts: new Set([...sheet.parts, ...carriedBy(sheet)]),
    held: new Set(sheet.give.held.map((id) => siteId(tree, id))),
  }));
  /** The parts whose contacts lie at each site. */
  const touched: Map<string, string[]> = new Map();
  for (
    const [id, part] of
    new Map(source.contacts.map((contact) => [contact.id, contact.part]))
  ) {
    const site: string = siteId(tree, id);
    const own: string[] | undefined = touched.get(site);
    if (own === undefined) touched.set(site, [part]);
    else own.push(part);
  }
  return {
    parts,
    sites: sites.map((site): IAutoMovieRigSite => {
      const own: readonly string[] = touched.get(site.id) ?? [];
      const sheet: ILaidSheet | undefined = lying.find((one) =>
        !firm || (!one.held.has(site.id) && own.some((part) => one.parts.has(part))))?.sheet;
      if (sheet === undefined || site.on.type !== "link") return site;
      const { position, rotation } = placeOf(site.on.id, site.on.frame);
      return {
        ...site,
        on: {
          type: "loose",
          id: sheet.id,
          points: AutoMovieGeometrySheetMeshOperations.carryingPoints(
            sheet.points,
            sheet.triangles,
            position,
          ),
          rotation,
        },
      };
    }),
    loose: sheets.map((sheet): IAutoMovieRigLooseSheet => {
      const { fabric, open } = sheet.give;
      const { carries, spread } = carriedParts(source, carriedBy(sheet), (
        place,
      ) =>
        AutoMovieGeometrySheetMeshOperations.carryingPoints(
          sheet.points,
          sheet.triangles,
          pointToRoot(place),
        ));
      return {
        type: "sheet",
        id: sheet.id,
        rest: Float64Array.from(sheet.points.flatMap((point) => AutoMovieGeometryVector3.toTuple(point))),
        fixed: firm ? fixedBy(sheet) : [],
        material: sheet.material,
        parts: sheet.parts,
        ...(fabric.damping === undefined ? {} : { retardation: fabric.damping }),
        ...(open === undefined ? {} : { open }),
        ...(carries.length === 0 ? {} : { carries }),
        triangles: sheet.triangles,
        thickness: Math.max(...sheet.pieces.map(({ form }) => form.thickness)),
        density: AutoMoviePhysicsSheetMechanics.density({
          mass: sheet.mass, spread, points: sheet.points, triangles: sheet.triangles,
        }),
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
  function lay(
    { id: part, parts: own, give }: ILimpPart<"sheet">,
  ): ILaidSheet | string {
    const solids: readonly IAutoMoviePhysicalShape[] = own.flatMap(
      (one) => source.solids[one] ?? [],
    );
    const bare: number = weigh(own);
    const [solid] = solids;
    if (solid === undefined) return "A limp part without a solid stays rigid.";
    if (bare <= 0) return "A limp part without a mass stays rigid.";
    // A wall that goes round has pieces through which its first thread runs. There the next axis is taken.
    const threads: readonly ("x" | "y" | "z")[] = solids.length === 1
      ? [give.along]
      : [
          give.along,
          ...(["x", "y", "z"] as const).filter((axis) => axis !== give.along),
        ];
    const forms: readonly AutoMovieGeometrySheetMeshOperations.ISheetForm[] = solids.flatMap(
      (one): readonly AutoMovieGeometrySheetMeshOperations.ISheetForm[] => {
        const transform: IAutoMovieRigidTransform = toRoot(one.transform);
        for (const thread of threads) {
          const form = AutoMovieGeometrySheetMeshOperations.sheetForm(
            { ...one, transform },
            AutoMovieGeometryQuaternion.rotateVector(transform.rotation, {
              x: Number(thread === "x"),
              y: Number(thread === "y"),
              z: Number(thread === "z"),
            }),
          );
          if (form !== null) return [form];
        }
        return [];
      },
    );
    const [form] = forms;
    if (form === undefined || forms.length < solids.length)
      return "A limp part without a plane in which its first thread runs stays rigid.";
    // What the sheet carries also contributes to its bending load.
    const cell: number = AutoMoviePhysicsSheetMechanics.cellLength({
      bend: give.fabric.bending,
      mass: bare,
      carried: weigh(carriedBy({ parts: own, give })),
      forms,
      gravity: AutoMovieGeometryGravity.STANDARD,
    });
    if (forms.some((one) => one.thickness > cell))
      return "A limp part that is thicker than half the length at which it bends under its own weight stays rigid.";
    const laid: Pick<ILaidSheet, "points" | "pieces"> | null =
      AutoMovieGeometrySheetMeshOperations.laySheetSurface(forms, cell);
    if (laid === null)
      return "A limp part whose solids do not stand edge on edge as one sheet stays rigid.";
    return {
      part,
      parts: own,
      id: looseId(part, taken),
      give,
      ...laid,
      triangles: Uint32Array.from(
        laid.pieces.flatMap(({ triangles }) => [...triangles]),
      ),
      mass: bare,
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
      for (
        const point of
        AutoMovieGeometrySheetMeshOperations.heldPoints(
          sheet,
          cornersOf(site).map(toSheet),
        )
      ) {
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

/** What a site is asked of each sheet. */
interface ILying {
  readonly sheet: ILaidSheet;

  /** Its own parts and those that lie on it. */
  readonly parts: ReadonlySet<string>;

  /** The sites that hold it. */
  readonly held: ReadonlySet<string>;
}

/** The other parts that lie on a sheet. */
function carriedBy(
  { parts, give }: Pick<ILaidSheet, "give" | "parts">,
): readonly string[] {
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
