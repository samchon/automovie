import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeShowcase } from "../../../templates/furniture/AutoMovieArchetypeShowcase";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const MOST_COPIES = 0xffff_ffff;
const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const MODELS = {
  "PW/SC482": { length: 48 * AutoMovieArchetypeUnits.INCH, mass: 170 * AutoMovieArchetypeUnits.POUND },
  "PW/SC702": { length: 70 * AutoMovieArchetypeUnits.INCH, mass: 190 * AutoMovieArchetypeUnits.POUND },
} as const;

/** Declare a glass display case whose two rear panes slide past each other for the clerk. */
export function declareShowcasePart(params: AutoMovieArchetypeShowcase.IPartParams = {}): IAutoMoviePartAssembly {
  const { model = "PW/SC482", shelves: asked = 2, mass, drawings, ...stated } = params;
  const entry = MODELS[model];
  const length: Measure = stated.length ?? entry.length;
  const height: Measure = stated.height ?? 38 * AutoMovieArchetypeUnits.INCH;
  const depth: Measure = stated.depth ?? 20 * AutoMovieArchetypeUnits.INCH;
  const base: Measure = stated.base ?? 0.1;
  const post: Measure = stated.post ?? 0.025;
  const glass: Measure = stated.glass ?? 0.006;
  const shelfDepth: Measure = stated.shelfDepth ?? 0.35;
  const overlap: Measure = stated.overlap ?? 0.05;
  const trackGap: Measure = stated.trackGap ?? 0.004;
  const slotWidth: Measure = stated.slotWidth ?? 0.02;
  const slotHeight: Measure = stated.slotHeight ?? 0.08;
  const slotInset: Measure = stated.slotInset ?? 0.03;

  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const negX: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const negZ: Measure = AutoMovieArchetypeMeasure.product([-1, z]);
  const lid: Measure = AutoMovieArchetypeMeasure.difference(height, glass);
  const side: Measure = AutoMovieArchetypeMeasure.difference(x, post);
  const negSide: Measure = AutoMovieArchetypeMeasure.product([-1, side]);
  const tall: Measure = AutoMovieArchetypeMeasure.difference(lid, base);
  const pane: Measure = AutoMovieArchetypeMeasure.sum([side, AutoMovieArchetypeMeasure.product([0.5, overlap])]);
  const travel: Measure = AutoMovieArchetypeMeasure.difference(side, AutoMovieArchetypeMeasure.product([0.5, overlap]));
  const middle: Measure = AutoMovieArchetypeMeasure.sum([base, AutoMovieArchetypeMeasure.product([0.5, tall])]);
  const fore: Measure = AutoMovieArchetypeMeasure.difference(z, glass);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  const addBlock = (member: string, mp: Record<string, IAutoMoviePartPort>, key: string, material: AutoMovieArchetypeMatter.Kind, low: Point, high: Point, share: number): void => {
    const id = `${member}-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.weighed(material),
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const mount = `solid-${key}`;
    mp[mount] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  addBlock("body", bodyPorts, "base", "birch", [negX, 0, negZ], [x, base, z], 30);
  const postDrawing = drawings?.["body-post"];
  uses["body-post"] = AutoMovieArchetypePart.repeat(
    AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.weighed("aluminium"),
        shape: { type: "box", width: post, height: tall, depth: post },
        weight: { type: "allocated", share: 1.3 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(postDrawing === undefined ? {} : { drawing: postDrawing }),
    })),
    [{ key: "frontLeft" }, { key: "frontRight" }, { key: "rearLeft" }, { key: "rearRight" }],
  );
  const px = AutoMovieArchetypeMeasure.difference(x, AutoMovieArchetypeMeasure.product([0.5, post]));
  const pz = AutoMovieArchetypeMeasure.difference(z, AutoMovieArchetypeMeasure.product([0.5, post]));
  for (const [copy, sx, sz] of [
    ["frontLeft", px, pz],
    ["frontRight", AutoMovieArchetypeMeasure.product([-1, px]), pz],
    ["rearLeft", px, AutoMovieArchetypeMeasure.product([-1, pz])],
    ["rearRight", AutoMovieArchetypeMeasure.product([-1, px]), AutoMovieArchetypeMeasure.product([-1, pz])],
  ] as const) {
    const mount = `solid-post-${copy}`;
    bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([sx, middle, sz], [0, 0, 0, 1]), "support");
    joins[`body-post-${copy}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref("body-post", "origin", copy));
  }
  addBlock("body", bodyPorts, "top", "glass", [negX, lid, negZ], [x, height, z], 10);
  addBlock("body", bodyPorts, "front", "glass", [negSide, base, fore], [side, lid, z], 15);
  addBlock("body", bodyPorts, "endLeft", "glass", [AutoMovieArchetypeMeasure.difference(x, glass), base, AutoMovieArchetypeMeasure.sum([negZ, post])], [x, lid, AutoMovieArchetypeMeasure.difference(z, post)], 6);
  addBlock("body", bodyPorts, "endRight", "glass", [negX, base, AutoMovieArchetypeMeasure.sum([negZ, post])], [AutoMovieArchetypeMeasure.sum([negX, glass]), lid, AutoMovieArchetypeMeasure.difference(z, post)], 6);

  for (const [key, site] of [
    ["top", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]), width: length, depth })],
    ["edge", AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([0, height, z], [0, 1, 0], [1, 0, 0]), length })],
    ["inside", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, base, 0], [0, 1, 0], [1, 0, 0]), width: AutoMovieArchetypeMeasure.product([2, side]), depth: AutoMovieArchetypeMeasure.difference(depth, AutoMovieArchetypeMeasure.product([2, post])) })],
  ] as const) {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  }

  for (const [sideName, sign, rear] of [
    ["left", 1, negZ],
    ["right", -1, AutoMovieArchetypeMeasure.sum([negZ, glass, trackGap])],
  ] as const) {
    const member = `${sideName}Door`;
    const mp: Record<string, IAutoMoviePartPort> = {};
    const outer = side;
    const inner = AutoMovieArchetypeMeasure.difference(side, pane);
    const far = AutoMovieArchetypeMeasure.difference(outer, slotInset);
    const near = AutoMovieArchetypeMeasure.difference(far, slotWidth);
    const sill = AutoMovieArchetypeMeasure.difference(middle, AutoMovieArchetypeMeasure.product([0.5, slotHeight]));
    const lintel = AutoMovieArchetypeMeasure.sum([middle, AutoMovieArchetypeMeasure.product([0.5, slotHeight])]);
    const front = AutoMovieArchetypeMeasure.sum([rear, glass]);
    const strip = (key: string, from: Measure, to: Measure, low: Measure, high: Measure, share: number): void => {
      const lx = sign === 1 ? from : AutoMovieArchetypeMeasure.product([-1, to]);
      const hx = sign === 1 ? to : AutoMovieArchetypeMeasure.product([-1, from]);
      addBlock(member, mp, key, "glass", [lx, low, rear], [hx, high, front], share);
    };
    const slotPos: Point = [
      AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([near, far])])]),
      middle,
      AutoMovieArchetypeMeasure.sum([rear, AutoMovieArchetypeMeasure.product([0.5, glass])]),
    ];
    const doorFrame = AutoMovieArchetypeLocalFrame.facing(slotPos, [-sign, 0, 0], [0, 0, 1]);
    bodyPorts[`${member}Mount`] = AutoMovieArchetypeLocalFrame.port(doorFrame, "support");
    mp.root = AutoMovieArchetypeLocalFrame.port(doorFrame, "base");
    strip("pane", inner, near, base, lid, 7);
    strip("stile", far, outer, base, lid, 0.4);
    strip("below", near, far, base, sill, 0.1);
    strip("above", near, far, lintel, lid, 0.1);
    const pullName = `${sideName}Pull`;
    const pullSite: Site = AutoMovieArchetypeContact.ledge({
      frame: AutoMovieArchetypeLocalFrame.facing(slotPos, [0, 0, -1], [0, 1, 0]),
      length: slotHeight,
      thickness: glass,
    });
    mp[pullName] = AutoMovieArchetypeLocalFrame.port(pullSite.frame, "support");
    uses[member] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mp, { [pullName]: pullSite }));
    joins[member] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", `${member}Mount`), AutoMovieArchetypePart.ref(member, "root"), [0, travel]);
    controls[member] = { joint: member };
    ports[pullName] = AutoMovieArchetypePart.ref(member, pullName);
    sites[pullName] = AutoMovieArchetypePart.ref(member, pullName);
  }

  uses.body = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(bodyPorts, bodySites),
    params.model === undefined ? undefined : {
      draw: AutoMovieArchetypeDraw.draw({
        family: "showcase",
        units: {},
        choices: {
          model: {
            value: params.model,
            options: { "PW/SC482": {}, "PW/SC702": {} },
          },
        },
      }),
    },
  );

  const shelfY: Measure = AutoMovieArchetypeMeasure.sum([
    base,
    AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.quantity("{shelf}"), asked + 1), tall]),
  ]);
  const shelfZ: Measure = AutoMovieArchetypeMeasure.difference(fore, AutoMovieArchetypeMeasure.product([0.5, shelfDepth]));
  const shelfWidth: Measure = AutoMovieArchetypeMeasure.product([2, side]);
  const shelfSite: Site = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([shelfY, AutoMovieArchetypeMeasure.product([0.5, glass])]), shelfZ], [0, 1, 0], [1, 0, 0]),
    width: shelfWidth,
    depth: shelfDepth,
  });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs: [["leftDoor", "rightDoor"], ["leftPull", "rightPull"]] })],
    },
    groups: [
      {
        count: { name: "shelves", value: asked, least: 0, most: MOST_COPIES, reason: "A case can show goods on its base." },
        index: "shelf",
        first: 1,
        each: {
          uses: {
            "body-shelf{shelf}": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
              element: {
                ...AutoMovieArchetypeMatter.weighed("glass"),
                shape: { type: "box", width: shelfWidth, height: glass, depth: shelfDepth },
                weight: { type: "allocated", share: 7 },
              },
              ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
            })),
          },
          childPorts: {
            body: {
              "solid-shelf{shelf}": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, shelfY, shelfZ], [0, 0, 0, 1]), "support"),
              "shelf{shelf}": AutoMovieArchetypeLocalFrame.port(shelfSite.frame, "support"),
            },
          },
          childSites: { body: { "shelf{shelf}": shelfSite } },
          joins: {
            "body-shelf{shelf}": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-shelf{shelf}"), AutoMovieArchetypePart.ref("body-shelf{shelf}", "origin")),
          },
          ports: { "shelf{shelf}": AutoMovieArchetypePart.ref("body", "shelf{shelf}") },
          sites: { "shelf{shelf}": AutoMovieArchetypePart.ref("body", "shelf{shelf}") },
        },
      },
    ],
    totalKg: mass ?? entry.mass,
  });
}
