import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];
type Point = readonly [Measure, Measure, Measure];
const mul = (value: Measure, share: number): Measure =>
  AutoMovieArchetypeMeasure.product([share, value]);
const sub = (a: Measure, b: Measure): Measure => AutoMovieArchetypeMeasure.difference(a, b);

interface IBuild {
  readonly bore?: number;
  readonly calibre?: number;
  readonly release?: number;
  readonly revolverBore?: number;
  readonly chambers?: number;
  readonly chamber?: number;
  readonly cylinder?: number;
  readonly windage?: number;
  readonly wall?: number;
  readonly barrel?: number;
  readonly slide?: { readonly rack?: number; readonly behind?: number };
  readonly trigger?: { readonly travel?: number };
  readonly hammerTravel?: { readonly full?: number };
  readonly [key: string]: unknown;
}

/** Declare a pistol, revolver or flintlock with frame-specific parts, loaded rounds and per-chamber sites. */
export function declareHandgunPart(input: {
  readonly frame?: "fullSize" | "compact" | "revolver" | "flintlock";
  readonly loaded?: boolean;
  readonly length?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly barrel?: Measure;
  readonly ball?: Measure;
  readonly triggerTravel?: Measure;
  readonly kg?: Measure;
  readonly load?: Measure;
  readonly build?: IBuild;
  readonly colors?: Readonly<Partial<Record<"steel" | "grip" | "stock" | "fittings" | "magazine" | "rounds" | "ball", string>>>;
} = {}): IAutoMoviePartAssembly {
  const frame = input.frame ?? "fullSize";
  const defaults = {
    fullSize: { length: 0.202, height: 0.139, width: 0.03, mass: 0.708, barrel: 0.114 },
    compact: { length: 0.185, height: 0.128, width: 0.03, mass: 0.67, barrel: 0.1 },
    revolver: {
      length: 0.33,
      height: AutoMovieArchetypeMeasure.product([5.5, AutoMovieArchetypeUnits.INCH]),
      width: 0.04,
      mass: 1.15666,
      barrel: 0.19,
    },
    flintlock: { length: 0.397, height: 0.14, width: 0.04, mass: 1.16, barrel: 0.2286 },
  }[frame]!;
  const baseKg = input.kg ?? defaults.mass;
  const totalKg = input.loaded === true && input.load !== undefined
    ? addMeasure(baseKg, input.load)
    : baseKg;
  const build: IBuild = input.build ?? {};
  const length = input.length ?? defaults.length;
  const height = input.height ?? defaults.height;
  const width = input.width ?? defaults.width;
  const bore = build.bore ?? 0.015;
  const ball = input.ball ?? 0.016;
  const calibre = frame === "revolver" ? build.revolverBore ?? 0.0115
    : frame === "flintlock" ? addMeasure(ball, build.windage ?? 0.0006)
      : build.calibre ?? 0.009;
  const barrelRadius = frame === "flintlock"
    ? addMeasure(mul(calibre, 0.5), build.wall ?? 0.004)
    : build.barrel ?? 0.0075;
  const behind = build.slide?.behind ?? 0.02;
  const rack = build.slide?.rack ?? 0.04;
  const triggerTravel = input.triggerTravel ?? build.trigger?.travel ?? 0.0125;
  const freed = mul(triggerTravel, build.release ?? 0.5);
  const colors = {
    steel: input.colors?.steel ?? "#2c2f33",
    grip: input.colors?.grip ?? "#2c2f33",
    stock: input.colors?.stock ?? "#6b4a2f",
    fittings: input.colors?.fittings ?? "#55595f",
    magazine: input.colors?.magazine ?? "#3f4246",
    rounds: input.colors?.rounds ?? "#b08d57",
    ball: input.colors?.ball ?? "#6f6f72",
  };
  const muzzle = sub(length, behind);
  const barrelLength = input.barrel ?? defaults.barrel;
  const barrelStart = sub(muzzle, barrelLength);
  const triggerY = sub(height, 0.048);
  const triggerZ = 0.07;
  const parts: Record<string, Part> = {
    barrel: {
      shape: { type: "tube", stations: [{ y: 0, outer: barrelRadius, inner: mul(calibre, 0.5) }, { y: barrelLength, outer: barrelRadius, inner: mul(calibre, 0.5) }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, sub(height, bore), barrelStart], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: colors.steel, weight: { type: "allocated" },
    },
    grip: {
      shape: { type: "box", width, height: mul(height, 0.55), depth: mul(length, 0.18) },
      at: [0, mul(height, 0.27), mul(length, -0.05)],
      material: frame === "flintlock" ? "wood" : "polymer",
      color: frame === "flintlock" ? colors.stock : colors.grip,
      weight: { type: "allocated" },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    mouth: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, sub(height, bore), muzzle], [0, 0, 1], [0, 1, 0]),
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, mul(height, 0.27), mul(length, -0.05)], [0, 0, -1], [0, 1, 0]),
      length: mul(height, 0.55),
      radius: mul(width, 0.5),
    }),
  };
  const partSites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  const addTrigger = (): void => {
    parts.trigger = {
      shape: { type: "box", width: 0.008, height: 0.02, depth: 0.008 },
      frame: AutoMovieArchetypeLocalFrame.facing([0, triggerY, triggerZ], [0, 0, -1], [0, 1, 0]),
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, triggerTravel], control: "trigger" },
      sites: {
        trigger: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []) }),
        triggerFace: AutoMovieArchetypeContact.point({
          frame: AutoMovieArchetypeLocalFrame.facing([0, -0.01, 0], [0, -1, 0], [1, 0, 0]),
        }),
      },
    };
    partSites.trigger = AutoMovieArchetypePart.ref("trigger", "trigger");
    partSites.triggerFace = AutoMovieArchetypePart.ref("trigger", "triggerFace");
  };
  const addSights = (rearZ: Measure, frontZ: Measure, sightY: Measure): void => {
    sites.sight = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, sightY, rearZ], []),
    });
    sites.frontSight = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, sightY, frontZ], []),
    });
  };
  if (frame === "fullSize" || frame === "compact") {
    const slideCenter: Point = [0, mul(height, 0.91), sub(mul(length, 0.5), behind)];
    const slideFrame = AutoMovieArchetypeLocalFrame.facing(slideCenter, [0, 0, -1], [0, 1, 0]);
    const slideLocal = (world: Point): Point => [
      sub(world[1], slideCenter[1]),
      mul(sub(world[2], slideCenter[2]), -1),
      mul(sub(world[0], slideCenter[0]), -1),
    ];
    const rearSight: Point = [0, height, -0.01];
    const frontSight: Point = [0, height, sub(length, 0.047)];
    const ejection: Point = [mul(width, 0.3), height, mul(length, 0.5)];
    parts.slide = {
      shape: { type: "box", width: mul(height, 0.18), height: length, depth: mul(width, 0.8) },
      frame: slideFrame,
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, rack], control: "slide" },
      sites: {
        sight: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns(slideLocal(rearSight), []) }),
        frontSight: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns(slideLocal(frontSight), []) }),
        ejection: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns(slideLocal(ejection), []) }),
        slide: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns(slideLocal(rearSight), []) }),
      },
    };
    partSites.sight = AutoMovieArchetypePart.ref("slide", "sight");
    partSites.frontSight = AutoMovieArchetypePart.ref("slide", "frontSight");
    partSites.ejection = AutoMovieArchetypePart.ref("slide", "ejection");
    partSites.slide = AutoMovieArchetypePart.ref("slide", "slide");
    addTrigger();
    parts.magazine = {
      shape: { type: "box", width: mul(width, 0.7), height: 0.04, depth: mul(length, 0.15) },
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0.02, 0.026], [0, -1, 0], [0, 0, 1]),
      material: "steel", color: colors.magazine, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.111], control: "magazineDrop" },
      sites: {
        magazineDrop: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0.02, 0], []) }),
      },
    };
    partSites.magazineDrop = AutoMovieArchetypePart.ref("magazine", "magazineDrop");
    sites.magazine = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0.026], []) });
    sites.chamber = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, sub(height, bore), barrelStart], [0, 0, -1], [0, 1, 0]),
    });
    parts.slideStop = {
      shape: { type: "box", width: 0.004, height: 0.015, depth: 0.03 },
      at: [mul(width, 0.4), mul(height, 0.82), 0.09],
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 20], control: "slideStop" },
    };
    parts.magazineRelease = {
      shape: { type: "box", width: 0.01, height: 0.01, depth: 0.012 },
      at: [0, mul(height, 0.4), 0.045],
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.005], control: "magazineRelease" },
    };
    if (input.loaded === true) {
      parts.chamberRound = {
        shape: { type: "tube", stations: [{ y: 0, outer: 0.0045 }, { y: 0.029, outer: 0.0045 }] },
        frame: AutoMovieArchetypeLocalFrame.turns([0, sub(height, bore), barrelStart], [{ axis: "x", degrees: 90 }]),
        material: "brass", color: colors.rounds, weight: { type: "drawing" },
      };
    }
  } else if (frame === "revolver") {
    const pitch = build.chamber ?? 0.0136;
    const centerY = sub(sub(height, bore), pitch);
    const diameter = build.chambers ?? 0.012;
    const cylinder = build.cylinder ?? 0.04;
    const full: Measure = build.hammerTravel?.full ?? AutoMovieArchetypeMeasure.ratio(
      AutoMovieArchetypeMeasure.product([1.75, AutoMovieArchetypeUnits.INCH, 180]),
      AutoMovieArchetypeMeasure.product([0.045, Math.PI]),
    );
    const cylinderFrame = AutoMovieArchetypeLocalFrame.facing([0, centerY, 0.07], [0, 0, 1], [1, 0, 0]);
    const rear = mul(cylinder, -0.5);
    const holes: AutoMovieArchetypeOutline.Ring[] = [];
    const cylinderSites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {};
    const chamberSpecs = [
      [1, 0],
      [2, 60],
      [3, 120],
      [4, 180],
      [5, 240],
      [6, 300],
    ] as const;
    for (const [index, angle] of chamberSpecs) {
      const cx = mul(AutoMovieArchetypeMeasure.sin(angle), -pitch);
      const cy = mul(AutoMovieArchetypeMeasure.cos(angle), pitch);
      holes.push(AutoMovieArchetypeOutline.bore({ diameter, middle: [cx, cy] }));
      cylinderSites[`chamber${index}`] = AutoMovieArchetypeContact.round({
        frame: AutoMovieArchetypeLocalFrame.facing([cx, cy, rear], [0, 0, -1], [1, 0, 0]),
        radius: mul(diameter, 0.5),
      });
      partSites[`chamber${index}`] = AutoMovieArchetypePart.ref("cylinder", `chamber${index}`);
      if (input.loaded === true) {
        parts[`round${index}`] = {
          carrier: "cylinder",
          shape: { type: "tube", stations: [{ y: 0, outer: mul(diameter, 0.48) }, { y: mul(cylinder, 0.95), outer: mul(diameter, 0.48) }] },
          frame: AutoMovieArchetypeLocalFrame.facing([cx, cy, rear], [0, 0, 1], [1, 0, 0]),
          material: "brass", color: colors.rounds, weight: { type: "drawing" },
        };
      }
    }
    parts.cylinder = {
      shape: {
        type: "extrusion",
        outer: AutoMovieArchetypeOutline.oval({ width: 0.044, height: 0.044 }),
        holes,
        depth: cylinder,
      },
      frame: cylinderFrame,
      ports: {
        base: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.facing([0, 0, rear], [0, 0, 1], [1, 0, 0]),
          "base",
        ),
      },
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: "endless", control: "cylinder", drive: "follower" },
      sites: cylinderSites,
    };
    const hammerFrame = AutoMovieArchetypeLocalFrame.facing([0, centerY, -0.02], [-1, 0, 0], [0, 0, 1]);
    parts.hammer = {
      shape: { type: "box", width: 0.01, height: 0.02, depth: 0.02 },
      frame: hammerFrame,
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, full], control: "hammer" },
      sites: {
        hammer: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, -0.02], []) }),
      },
    };
    partSites.hammer = AutoMovieArchetypePart.ref("hammer", "hammer");
    const gateFrame = AutoMovieArchetypeLocalFrame.facing([-0.02, centerY, 0.06], [0, -1, 0], [1, 0, 0]);
    parts.gate = {
      shape: { type: "box", width: 0.008, height: 0.04, depth: 0.025 },
      frame: gateFrame,
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 90], control: "gate" },
      sites: {
        gate: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, -0.02], []) }),
      },
    };
    partSites.gate = AutoMovieArchetypePart.ref("gate", "gate");
    addTrigger();
    sites.cylinder = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, centerY, 0.07], []) });
    sites.sight = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, height, -0.01], []) });
    sites.frontSight = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, height, sub(length, 0.047)], []) });
    return buildAssembly({
      parts,
      sites,
      partSites,
      totalKg,
      rig: {
        couplings: [AutoMovieArchetypeCoupling.notch({ id: "hammerSear", drawn: "hammer", by: "trigger", freed, notches: [AutoMovieArchetypeMeasure.ratio(full, 1.75), full] }), {
          type: "table",
          id: "hammerCylinder",
          leader: { of: "hammer" },
          follower: { of: "cylinder" },
          rows: [
            { leader: 0, follower: 0 },
            { leader: full, follower: 60 },
          ],
        }],
      },
    });
  } else {
    const cockFrame = AutoMovieArchetypeLocalFrame.facing([-0.03, height, 0.16], [-1, 0, 0], [0, 0, 1]);
    parts.cock = {
      shape: { type: "box", width: 0.012, height: 0.03, depth: 0.02 },
      frame: cockFrame,
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 55], control: "cock" },
      sites: {
        cock: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []) }),
        spur: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, -0.02], []) }),
      },
    };
    partSites.cock = AutoMovieArchetypePart.ref("cock", "cock");
    partSites.spur = AutoMovieArchetypePart.ref("cock", "spur");
    const frizzenFrame = AutoMovieArchetypeLocalFrame.facing([-0.03, height, 0.18], [1, 0, 0], [0, 0, 1]);
    parts.frizzen = {
      shape: { type: "box", width: 0.018, height: 0.025, depth: 0.012 },
      frame: frizzenFrame,
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 70], control: "frizzen" },
      sites: {
        frizzen: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0.02], []) }),
      },
    };
    partSites.frizzen = AutoMovieArchetypePart.ref("frizzen", "frizzen");
    addTrigger();
    sites.sight = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, height, -0.01], []) });
    sites.frontSight = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, height, sub(length, 0.047)], []) });
    sites.pan = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([-0.03, height, 0.1834], [0, 1, 0], [1, 0, 0]),
    });
    if (input.loaded === true) {
      parts.ball = {
        shape: { type: "sphere", radius: mul(ball, 0.5) },
        at: [0, sub(height, bore), sub(muzzle, 0.015)],
        material: "lead", color: colors.ball, weight: { type: "drawing" },
      };
    }
  }
  addSights(-0.01, sub(length, 0.047), height);
  return buildAssembly({
    parts,
    sites,
    partSites,
    ...(frame === "flintlock" ? {
      rig: { couplings: [AutoMovieArchetypeCoupling.notch({ id: "cockSear", drawn: "cock", by: "trigger", freed, notches: [55] })] },
    } : {}),
    totalKg,
  });
}

function addMeasure(a: Measure, b: Measure): Measure {
  return AutoMovieArchetypeMeasure.sum([a, b]);
}
