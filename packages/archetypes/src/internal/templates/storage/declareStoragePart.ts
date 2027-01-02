import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeStorage } from "../../../templates/furniture/AutoMovieArchetypeStorage";
import { STORAGE_FORMS } from "./STORAGE_FORMS";
import { STORAGE_MODELS } from "./STORAGE_MODELS";
import { STORAGE_REFERENCE } from "./STORAGE_REFERENCE";
import type { IStorageMember } from "./IStorageMember";
import { storageDoor } from "./storageDoor";
import { storageDrawer } from "./storageDrawer";
import { STORAGE_BOARD_FINISH } from "./STORAGE_BOARD_FINISH";
import type { IStorageSite } from "./IStorageSite";
import type { IStorageSolid } from "./IStorageSolid";
import { STORAGE_IDENTITY } from "./STORAGE_IDENTITY";
import type { StorageMaterial } from "./StorageMaterial";
import type { StorageMeasure } from "./StorageMeasure";
import { storageBlock } from "./storageBlock";
import { storageCase } from "./storageCase";
import { storageCornerCopies } from "./storageCornerCopies";
import { storageLeast } from "./storageLeast";
import { storageMinus } from "./storageMinus";
import { storagePad } from "./storagePad";
import { storagePlus } from "./storagePlus";
import { storageRatio } from "./storageRatio";
import { storageTimes } from "./storageTimes";

type Dimension = Exclude<AutoMovieArchetypeStorage.Dimension, "mass">;
const MOST_COPIES: number = 0xffff_ffff;

/** Default figures of each named storage kind, including empty mass in kilograms. */
function usual(
  kind: AutoMovieArchetypeStorage.Kind,
): Readonly<{ mass: number } & Partial<Record<Dimension, number>>> {
  switch (kind) {
    case "wardrobe":
      return { mass: 70, height: 2 };
    case "locker":
      return { mass: 35 };
    case "chest":
      return { mass: 35, height: 0.9 };
    case "filingCabinet":
      return { mass: 50 };
    case "bookcase":
      return { mass: 34 };
  }
}

/** Named kind whose reference supplies open dimensions for an authored form. */
function alike({ front, base }: AutoMovieArchetypeStorage.IForm): AutoMovieArchetypeStorage.Kind {
  if (front === "drawers") return "chest";
  if (front === "open") return "bookcase";
  return base === "legs" ? "locker" : "wardrobe";
}

function sized(
  reference: Readonly<Partial<Record<Dimension, StorageMeasure>>>,
  stated: Readonly<Partial<Record<Dimension, StorageMeasure>>>,
): Record<Dimension, StorageMeasure> {
  const result: Partial<Record<Dimension, StorageMeasure>> = { ...reference };
  for (const key of Object.keys(stated) as Dimension[]) {
    if (stated[key] !== undefined) result[key] = stated[key];
  }
  return result as Record<Dimension, StorageMeasure>;
}

interface IBuiltMembers {
  readonly uses: Record<string, IAutoMoviePartUse>;
  readonly joins: Record<string, IAutoMoviePartAssembly["joins"][string]>;
  readonly ports: Record<string, IAutoMoviePartRef>;
  readonly sites: Record<string, IAutoMoviePartRef>;
  readonly controls: Record<string, IAutoMoviePartAssembly.Control>;
  readonly frames: Record<string, Record<string, IAutoMoviePartPort>>;
  readonly contacts: Record<string, Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]>>;
}

function buildMembers(members: Readonly<Record<string, IStorageMember>>): IBuiltMembers {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {};
  const contacts: Record<string, Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]>> = {};

  const frameOf = (name: string): Record<string, IAutoMoviePartPort> => (frames[name] ??= {});
  const contactOf = (name: string): Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> =>
    (contacts[name] ??= {});

  for (const [name, member] of Object.entries(members)) {
    const own = frameOf(name);
    const ownContacts = contactOf(name);
    if (name !== "body" && member.joint !== undefined) {
      const mountName = `${name}Mount`;
      const bodyFrames = frameOf("body");
      bodyFrames[mountName] = AutoMovieArchetypeLocalFrame.port(member.joint.frame, "support");
      own.root = AutoMovieArchetypeLocalFrame.port(member.joint.frame, "base");
      const from = AutoMovieArchetypePart.ref("body", mountName);
      const to = AutoMovieArchetypePart.ref(name, "root");
      const axisOptions = member.joint.drive === undefined ? undefined : { drive: member.joint.drive };
      const joint: IAutoMoviePartAxis = member.joint.type === "hinge"
        ? AutoMovieArchetypePart.hinge(from, to, member.joint.range, axisOptions)
        : AutoMovieArchetypePart.slide(from, to, member.joint.range, axisOptions);
      joins[name] = joint;
      controls[name] = { joint: name };
    }
    for (const [key, solid] of Object.entries(member.solids)) {
      const id = `${name}-${key}`;
      const place = `solid-${key}`;
      own[place] = AutoMovieArchetypeLocalFrame.port(solid.frame, "support");
      uses[id] = AutoMovieArchetypePart.use(solid.leaf);
      joins[id] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(name, place),
        AutoMovieArchetypePart.ref(id, "origin"),
      );
    }
    for (const [key, entry] of Object.entries(member.sites ?? {})) {
      ownContacts[key] = entry.site;
      own[key] = AutoMovieArchetypeLocalFrame.port(entry.frame, "support");
      const ref = AutoMovieArchetypePart.ref(name, key);
      sites[key] = ref;
      ports[key] = ref;
    }
  }
  return { uses, joins, ports, sites, controls, frames, contacts };
}

function buildGroupBody(
  members: Readonly<Record<string, IStorageMember>>,
  couplings?: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[],
): IAutoMoviePartAssembly.IGroupBody {
  const built = buildMembers(members);
  const bodyFrames = built.frames.body ?? {};
  const bodyContacts = built.contacts.body ?? {};
  for (const [name, memberFrames] of Object.entries(built.frames)) {
    if (name === "body") continue;
    built.uses[name] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(memberFrames, built.contacts[name]),
    );
  }
  return {
    uses: built.uses,
    joins: built.joins,
    ports: built.ports,
    sites: built.sites,
    controls: built.controls,
    childPorts: { body: bodyFrames },
    childSites: { body: bodyContacts },
    ...(couplings === undefined ? {} : { rig: { couplings } }),
  };
}

/** Declare a hollow case on the floor, plinth or legs with doors, drawers or shelves. */
export function declareStoragePart(
  params: AutoMovieArchetypeStorage.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "bookcase", form: own, model, mass, drawers, shelves, drawings, ...stated } =
    params;
  const catalogue = model !== undefined && model !== "specimen" ? model : undefined;
  const form: AutoMovieArchetypeStorage.IForm = own ?? STORAGE_FORMS[kind];
  const like: AutoMovieArchetypeStorage.Kind = own === undefined ? kind : alike(own);
  const listed: Partial<Record<string, Readonly<Record<string, object>>>> = STORAGE_MODELS;
  const { mass: empty, ...figures } = usual(like);
  const standard = {
    wardrobe: "CLIP top 95",
    chest: "3832-E14",
    locker: "12x18",
    bookcase: "only",
    filingCabinet: "only",
  } as const;
  const options = listed[like] ?? { only: {} };
  const size = sized(
    {
      ...STORAGE_REFERENCE.locker,
      ...STORAGE_REFERENCE.bookcase,
      ...STORAGE_REFERENCE[like],
      ...figures,
      ...options[standard[like]],
      ...options[catalogue ?? standard[like]],
    },
    stated,
  );
  const { width, height, depth, panel, leaf } = size;
  const material: StorageMaterial = form.matter === "steel" ? "steel" : "birch";
  const raised = form.base === "plinth";
  const foot: StorageMeasure = form.base === "legs" ? size.legs : 0;
  const crown = storagePlus(foot, height);
  const halfWidth = storageTimes(0.5, width);
  const rear = storageTimes(-0.5, depth);
  const mouth = form.front === "open"
    ? storageTimes(0.5, depth)
    : storageMinus(storageTimes(0.5, depth), leaf);
  const inner = storageMinus(width, storageTimes(2, panel));
  const back = storagePlus(rear, panel);
  const below = storagePlus(foot, raised ? size.plinth : 0);
  const ground = raised ? below : storagePlus(foot, panel);
  const ceiling = storageMinus(crown, panel);

  const bodySolids: Record<string, IStorageSolid> = {
    ...storageCase(
      material,
      [storageTimes(-1, halfWidth), foot, rear],
      [halfWidth, crown, mouth],
      panel,
      ["left", "right", "back", "roof"],
      (side) => drawings?.[`body-${side}`],
    ),
    bottom: storageBlock(
      material,
      [storageTimes(-0.5, inner), foot, back],
      [storageTimes(0.5, inner), ground, mouth],
      drawings?.["body-bottom"],
    ),
  };

  const bodySites: Record<string, IStorageSite> = {
    push: storagePad([depth, crown], [halfWidth, storageTimes(0.5, crown), 0], "+x"),
    top: storagePad([width, depth], [0, crown, 0], "+y"),
  };

  const shelf = (over: StorageMeasure, key: string): { board: IStorageSolid; site: IStorageSite } => ({
    board: storageBlock(
      material,
      [storageTimes(-0.5, inner), storageMinus(over, panel), back],
      [storageTimes(0.5, inner), over, mouth],
      drawings?.[`body-${key}`],
    ),
    site: storagePad(
      [inner, storageMinus(mouth, back)],
      [0, over, storageTimes(0.5, storagePlus(back, mouth))],
      "+y",
    ),
  });

  const members: Record<string, IStorageMember> = {
    body: { solids: bodySolids, sites: bodySites },
  };
  const pairs: (readonly [string, string])[] = [];
  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  const slideLength: StorageMeasure | undefined = form.front === "drawers"
    ? stated.slideLength ?? storageLeast(size.travel, storageMinus(storageMinus(mouth, back), size.rearGap))
    : undefined;

  if (form.front === "drawers") {
    const asked = drawers ?? form.drawers;
    const pitch = storageRatio(storageMinus(crown, below), asked);
    const drawer = storageDrawer(
      { ...size, slideLength: slideLength! },
      {
        key: "{bay}",
        material,
        middle: storagePlus(below, storageTimes(storageMinus(AutoMovieArchetypeMeasure.quantity("{bay}"), 0.5), pitch)),
        pitch,
        inner,
        back,
        mouth,
        drawings,
      },
    );
    groups.push({
      count: { name: "drawers", value: asked, least: 1, most: MOST_COPIES, reason: "A chest has a drawer." },
      index: "bay",
      first: 1,
      each: buildGroupBody(
        { body: { solids: drawer.tracks }, ...drawer.members },
        [
          AutoMovieArchetypeCoupling.follow(
            { id: "slide{bay}Follows", leader: "drawer{bay}", follower: "slide{bay}" },
            0.5,
          ),
        ],
      ),
    });
  } else {
    if (form.shelves === "hat") {
      const hat = shelf(storagePlus(foot, size.shelfHeight), "shelf1");
      bodySolids.shelf1 = hat.board;
      bodySites.shelf1 = hat.site;
    } else {
      const asked = shelves ?? form.shelves;
      const room = storageMinus(ceiling, ground);
      const index = AutoMovieArchetypeMeasure.quantity("{shelf}");
      const over = raised
        ? storagePlus(ground, storageTimes(storageRatio(storageMinus(index, 1), asked), room), panel)
        : storagePlus(ground, storageTimes(storageRatio(index, storagePlus(asked, 1)), room), storageTimes(0.5, panel));
      const { board, site } = shelf(over, "shelf{shelf}");
      groups.push({
        count: { name: "shelves", value: asked, least: 0, most: MOST_COPIES, reason: "A case can be one space." },
        index: "shelf",
        first: 1,
        each: buildGroupBody({
          body: { solids: { "shelf{shelf}": board }, sites: { "shelf{shelf}": site } },
        }),
      });
    }
    if (form.front === "doors") {
      const both = form.hinges === "both";
      for (const side of both ? (["left", "right"] as const) : [form.hinges]) {
        const sign = side === "left" ? 1 : -1;
        const memberName = both ? `${side}Door` : "door";
        members[memberName] = storageDoor({
          memberName,
          sign,
          edge: storageTimes(sign, halfWidth),
          width: both ? halfWidth : width,
          low: below,
          high: crown,
          face: storageTimes(0.5, depth),
          leaf,
          material,
          swing: size.swing,
          pull: {
            name: both ? `${side}Pull` : "doorPull",
            height: size.pullHeight,
            inset: size.pullInset,
            length: size.pullLength,
            diameter: size.pullDiameter,
            clearance: size.pullClearance,
          },
          drawings,
        });
      }
      if (both) pairs.push(["leftDoor", "rightDoor"], ["leftPull", "rightPull"]);
    }
  }

  const built = buildMembers(members);
  const bodyFrames: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(STORAGE_IDENTITY, "base"),
    ...(built.frames.body ?? {}),
  };

  if (form.base === "legs") {
    const legLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.shared(material),
        shape: { type: "box", width: size.legWidth, height: foot, depth: size.legWidth },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(STORAGE_IDENTITY, "base") },
      drawing: drawings?.["body-leg"] ?? STORAGE_BOARD_FINISH,
    });
    const copies = storageCornerCopies(
      storageMinus(halfWidth, storageTimes(0.5, size.legWidth)),
      storageMinus(storageTimes(0.5, depth), storageTimes(0.5, size.legWidth)),
      storageTimes(0.5, foot),
    );
    built.uses["body-leg"] = AutoMovieArchetypePart.repeat(
      AutoMovieArchetypePart.use(legLeaf),
      Object.keys(copies).map((key) => ({ key })),
    );
    for (const [copy, at] of Object.entries(copies)) {
      const place = `solid-leg-${copy}`;
      bodyFrames[place] = AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1]),
        "support",
      );
      built.joins[`body-leg-${copy}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", place),
        AutoMovieArchetypePart.ref("body-leg", "origin", copy),
      );
    }
  }

  built.uses.body = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(bodyFrames, built.contacts.body),
  );
  for (const name of Object.keys(members)) {
    if (name === "body") continue;
    built.uses[name] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(built.frames[name] ?? {}, built.contacts[name]),
    );
  }

  const symmetries = pairs.length > 0
    ? [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "x", across: "x", pairs })]
    : undefined;
  const childDrawings = groups.length > 0 && drawings !== undefined
    ? Object.fromEntries(
        Object.entries(drawings).flatMap(([key, drawing]) =>
          drawing === undefined || Object.hasOwn(built.uses, key) ? [] : [[key, drawing] as const],
        ),
      )
    : undefined;

  const storageCount = form.front === "drawers"
    ? (drawers ?? form.drawers)
    : (form.shelves === "hat" ? 1 : (shelves ?? form.shelves));
  const storageKeys: Dimension[] = [
    "width",
    "panel",
    ...(form.front === "open" ? [] : (["depth", "leaf", "pullLength", "pullDiameter"] as Dimension[])),
    ...(form.front === "drawers"
      ? (["height", "boxRoom", "wall", "slideHeight", "slideSpace", "slideMember", "slideLength", "travel", ...(raised ? (["plinth"] as Dimension[]) : [])] as Dimension[])
      : form.shelves === "hat"
        ? (["height", "shelfHeight", ...(raised ? (["plinth"] as Dimension[]) : [])] as Dimension[])
        : (["height", ...(raised ? (["plinth"] as Dimension[]) : [])] as Dimension[])),
  ];
  const uniqueKeys = [...new Set(storageKeys)];
  const storageFixed: Partial<Record<Dimension, number>> = {};
  const storageBindings: Partial<Record<Dimension, StorageMeasure>> = {};
  for (const key of uniqueKeys) {
    const val = key === "slideLength" ? slideLength : size[key];
    if (typeof val === "number") storageFixed[key] = val;
    else if (val !== undefined) storageBindings[key] = val;
  }
  const hasFitInputs = Object.keys(storageFixed).length + Object.keys(storageBindings).length === uniqueKeys.length;
  const storageUnits = Object.fromEntries(uniqueKeys.map((key) => [key, "m" as const])) as Record<Dimension, "m">;
  const storageConstraints = [
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { width: 1, panel: -2 },
      minimum: 0,
      reason: "The sides leave room between them.",
    }),
    ...(form.front === "open"
      ? []
      : [
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { depth: 1, panel: -1, leaf: -1 },
            minimum: 0,
            reason: "The back and the front leave room between them.",
          }),
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { pullLength: 1, pullDiameter: -2 },
            minimum: 0,
            reason: "A pull's two feet stand apart.",
          }),
        ]),
    ...(form.front === "drawers"
      ? [
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: {
              height: 1,
              ...(raised ? { plinth: -1 } : {}),
              boxRoom: AutoMovieArchetypeMeasure.product([-2, storageCount]),
              wall: AutoMovieArchetypeMeasure.product([-1, storageCount]),
            },
            minimum: 0,
            reason: "Each drawer has walls above its bottom.",
          }),
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: {
              height: 1,
              ...(raised ? { plinth: -1 } : {}),
              slideHeight: AutoMovieArchetypeMeasure.product([-1, storageCount]),
            },
            minimum: 0,
            reason: "The slides of one drawer end below the next.",
          }),
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { slideSpace: 1, slideMember: -3 },
            minimum: 0,
            reason: "Three slide members lie side by side beside a drawer.",
          }),
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { slideLength: 1, travel: -0.5 },
            minimum: 0,
            reason: "The middle member keeps hold of the drawer and the case.",
          }),
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { depth: 1, leaf: -1, panel: -1, slideLength: -1 },
            minimum: 0,
            reason: "The slides end before the back.",
          }),
        ]
      : form.shelves === "hat"
        ? [
            AutoMovieArchetypeDraw.constraint<Dimension>({
              terms: { height: 1, shelfHeight: -1, panel: -1 },
              minimum: 0,
              reason: "The hat shelf stands under the roof.",
            }),
            AutoMovieArchetypeDraw.constraint<Dimension>({
              terms: raised
                ? { shelfHeight: 1, panel: -1, plinth: -1 }
                : { shelfHeight: 1, panel: -2 },
              minimum: 0,
              reason: "The hat shelf stands over the bottom.",
            }),
          ]
        : [
            AutoMovieArchetypeDraw.constraint<Dimension>({
              terms: raised
                ? { height: 1, plinth: -1, panel: AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([storageCount, 1])]) }
                : { height: 1, panel: AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([storageCount, 2])]) },
              minimum: 0,
              reason: "Every shelf has room above it.",
            }),
          ]),
  ];

  const STORAGE_KIND_KEYS: Readonly<Record<AutoMovieArchetypeStorage.Kind, readonly Dimension[]>> = {
    wardrobe: ["width", "height", "depth", "panel", "leaf", "pullHeight", "pullInset", "pullLength", "pullDiameter", "pullClearance", "swing"],
    locker: ["width", "height", "depth", "panel", "leaf", "legs", "legWidth", "shelfHeight", "pullHeight", "pullInset", "pullLength", "pullDiameter", "pullClearance", "swing"],
    chest: ["width", "height", "depth", "panel", "leaf", "plinth", "pullInset", "pullLength", "pullDiameter", "pullClearance", "travel", "slideLength", "slideSpace", "slideHeight", "slideMember", "wall", "reveal", "boxRoom", "rearGap"],
    filingCabinet: ["width", "height", "depth", "panel", "leaf", "plinth", "pullInset", "pullLength", "pullDiameter", "pullClearance", "travel", "slideLength", "slideSpace", "slideHeight", "slideMember", "wall", "reveal", "boxRoom", "rearGap"],
    bookcase: ["width", "height", "depth", "panel", "plinth"],
  };
  const allStorageDims = [...new Set(Object.values(STORAGE_KIND_KEYS).flat())];
  const foreignStorage: Partial<Record<Dimension, number>> = {};
  if (own === undefined) {
    const ownKeys = new Set<string>(STORAGE_KIND_KEYS[kind]);
    for (const [key, value] of Object.entries(stated)) {
      if (typeof value === "number" && !ownKeys.has(key) && allStorageDims.includes(key as Dimension)) {
        foreignStorage[key as Dimension] = value;
      }
    }
  }
  const modelOptions = Object.fromEntries(
    Object.entries(options).map(([key, entry]) => {
      const bands = Object.fromEntries(
        Object.entries(entry as Readonly<Record<string, number>>).flatMap(([dim, val]) =>
          dim === "swing"
            ? [[dim, AutoMovieArchetypeDraw.value("degrees", val, { type: "estimate", reason: `Nominal ${key} hinge angle.` })]]
            : dim === "travel" || dim === "width" || dim === "depth"
              ? [[dim, AutoMovieArchetypeDraw.value("m", val, { type: "estimate", reason: `Nominal ${key} ${dim}.` })]]
              : [],
        ),
      );
      return [key, Object.keys(bands).length === 0 ? {} : { bands }];
    }),
  );
  const catalogueFixed: Partial<Record<Dimension, number>> = {};
  if (catalogue !== undefined) {
    for (const dim of ["swing", "travel", "width", "depth"] as const) {
      if (typeof stated[dim] === "number") catalogueFixed[dim] = stated[dim];
    }
  }
  const mergedFixed: Partial<Record<Dimension, number>> = {
    ...(hasFitInputs ? storageFixed : {}),
    ...catalogueFixed,
    ...foreignStorage,
  };
  const mergedUnits = Object.fromEntries(
    [...new Set([...uniqueKeys, ...(Object.keys(mergedFixed) as Dimension[])])].map((k) => [
      k,
      (k === "swing" ? "degrees" : "m") as "degrees" | "m",
    ]),
  ) as Record<Dimension, "degrees" | "m">;
  const hasKindChoice = Object.keys(foreignStorage).length > 0;
  const draw = catalogue === undefined && !hasFitInputs && !hasKindChoice
    ? undefined
    : {
        family: like,
        units: hasFitInputs ? { ...mergedUnits, ...storageUnits } : mergedUnits,
        ...(Object.keys(mergedFixed).length === 0 ? {} : { fixed: mergedFixed }),
        ...(hasFitInputs ? { constraints: storageConstraints } : {}),
        ...(catalogue === undefined && !hasKindChoice
          ? {}
          : {
              choices: {
                ...(catalogue === undefined
                  ? {}
                  : { model: { value: catalogue, options: modelOptions } }),
                ...(hasKindChoice
                  ? {
                      kind: {
                        value: kind,
                        options: Object.fromEntries(
                          (Object.keys(STORAGE_KIND_KEYS) as AutoMovieArchetypeStorage.Kind[]).map((k) => [
                            k,
                            {
                              limits: Object.fromEntries(
                                STORAGE_KIND_KEYS[k].map((dim) => [
                                  dim,
                                  AutoMovieArchetypeDraw.limitRange(dim === "swing" ? "degrees" : "m", 0, null, `A ${k} has a ${dim}.`, { open: "minimum" /* absent dimensions stay optional */ }),
                                ]),
                              ),
                            },
                          ]),
                        ),
                      },
                    }
                  : {}),
              },
            }),
      };

  return AutoMovieArchetypePart.assemble({
    ...(draw === undefined ? {} : { draw }),
    ...(hasFitInputs && Object.keys(storageBindings).length ? { bindings: storageBindings } : {}),
    base: "body",
    ...(groups.length > 0 ? { groups } : {}),
    ...(childDrawings !== undefined && Object.keys(childDrawings).length > 0 ? { childDrawings } : {}),
    uses: built.uses,
    joins: built.joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      ...built.ports,
    },
    sites: built.sites,
    controls: built.controls,
    ...(symmetries === undefined ? {} : { rig: { symmetries } }),
    totalKg: mass ?? empty,
  });
}
