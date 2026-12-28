import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { declareHelmPart } from "./declareHelmPart";
import { declareSpokedRingPart } from "./declareSpokedRingPart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a pure reusable watercraft assembly (boat, canoe, kayak, rowboat, pulling boat,
 * double scull, dinghy, or scenic ship) with zero rolling bands and explicit marine controls.
 */
export function declareWatercraftPart(params: {
  readonly kind:
    | "canoe"
    | "rowboat"
    | "pullingBoat"
    | "launch"
    | "kayak"
    | "dinghy"
    | "doubleScull"
    | "scenicShip"
    | "own";
  readonly length?: Measure;
  readonly beam?: Measure;
  readonly depth?: Measure;
  readonly oars?: "fitted" | "none";
  readonly jib?: "fitted" | "none";
  readonly material?: string;
  readonly helm?: IAutoMoviePart | IAutoMoviePartUse;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const material: string = params.material ?? "wood";
  const length: Measure =
    params.length ??
    (params.kind === "scenicShip"
      ? 14.0
      : params.kind === "doubleScull"
        ? 9.8
        : params.kind === "kayak"
          ? 4.2
          : 4.9);
  const beam: Measure =
    params.beam ??
    (params.kind === "scenicShip"
      ? 4.2
      : params.kind === "doubleScull"
        ? 0.34
        : params.kind === "kayak"
          ? 0.62
          : 1.15);
  const depth: Measure =
    params.depth ?? (params.kind === "scenicShip" ? 1.6 : 0.45);

  const halfLength: Measure = scaled(0.5, length);
  const negHalfLength: Measure = scaled(-0.5, length);
  const halfBeam: Measure = scaled(0.5, beam);
  const negHalfBeam: Measure = scaled(-0.5, beam);
  const halfDepth: Measure = scaled(0.5, depth);
  const negHalfDepth: Measure = scaled(-0.5, depth);

  const hull: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: beam, height: depth, depth: length },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "density", kgPerM3: 180 },
    },
    ports: {
      base: partPort([0, negHalfDepth, 0], "base"),
      leftOarlock: partPort([halfBeam, halfDepth, 0], "support"),
      rightOarlock: partPort([negHalfBeam, halfDepth, 0], "support"),
      bowLeftOarlock: partPort([halfBeam, halfDepth, scaled(0.18, length)], "support"),
      bowRightOarlock: partPort([negHalfBeam, halfDepth, scaled(0.18, length)], "support"),
      strokeLeftOarlock: partPort([halfBeam, halfDepth, scaled(-0.18, length)], "support"),
      strokeRightOarlock: partPort([negHalfBeam, halfDepth, scaled(-0.18, length)], "support"),
      leftFootTrack: partPort([scaled(0.35, beam), 0, scaled(0.18, length)], "support", PART_FRAMES.Y_TO_POS_Z),
      rightFootTrack: partPort([scaled(-0.35, beam), 0, scaled(0.18, length)], "support", PART_FRAMES.Y_TO_POS_Z),
      bowSeatTrack: partPort([0, 0, scaled(0.12, length)], "support", PART_FRAMES.Y_TO_POS_Z),
      strokeSeatTrack: partPort([0, 0, scaled(-0.2, length)], "support", PART_FRAMES.Y_TO_POS_Z),
      rudderMount: partPort([0, 0, negHalfLength], "support"),
      mastStep: partPort([0, halfDepth, scaled(0.18, length)], "support"),
      daggerboardSlot: partPort([0, 0, 0], "support"),
      helmMount: partPort([0, halfDepth, scaled(-0.28, length)], "support"),
    },
    sites: {
      bow: {
        frame: partFrame([0, halfDepth, halfLength]),
        surface: { type: "point" },
        material,
      },
      stern: {
        frame: partFrame([0, halfDepth, negHalfLength]),
        surface: { type: "point" },
        material,
      },
      gunwale: {
        frame: partFrame([halfBeam, halfDepth, 0]),
        surface: { type: "rectangle", width: 0.06, depth: length },
        material,
      },
      inside: {
        frame: partFrame([0, scaled(-0.25, depth), 0]),
        surface: { type: "rectangle", width: scaled(0.8, beam), depth: scaled(0.8, length) },
        material,
      },
      seat: {
        frame: partFrame([0, 0, scaled(-0.1, length)]),
        surface: { type: "rectangle", width: scaled(0.75, beam), depth: 0.36 },
        material,
      },
      top: {
        frame: partFrame([0, halfDepth, 0]),
        surface: { type: "rectangle", width: beam, depth: length },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const makeOar = (name: string): IAutoMoviePartAssembly => {
    const loom: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: 0.022, inner: 0 },
            { y: 2.4, outer: 0.018, inner: 0 },
          ],
        },
        material: "wood",
        weight: { type: "measured", kg: 2.1 },
      },
      ports: { pivot: partPort([0, 0.7, 0], "base") },
      sites: {
        grip: {
          frame: partFrame([0, 0.12, 0]),
          surface: { type: "round", radius: 0.018, thickness: 0.16 },
          material: "wood",
        },
        tip: {
          frame: partFrame([0, 2.4, 0]),
          surface: { type: "rectangle", width: 0.12, depth: 0.5 },
          material: "wood",
        },
      },
    });
    const swivel = A.frame({
      pin: partPort([0, 0, 0], "base"),
      dipAxis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
    });
    return A.assemble({
      base: "swivel",
      uses: { swivel: A.use(swivel), [name]: A.use(loom) },
      joins: {
        dip: A.hinge(A.ref("swivel", "dipAxis"), A.ref(name, "pivot"), [-25, 25]),
      },
      ports: { pin: A.ref("swivel", "pin") },
      controls: { dip: { joint: "dip" } },
      sites: {
        grip: A.ref(name, "grip"),
        tip: A.ref(name, "tip"),
      },
    });
  };

  const uses: Record<string, IAutoMoviePartUse> = { hull: A.use(hull) };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {
    bow: A.ref("hull", "bow"),
    stern: A.ref("hull", "stern"),
    gunwale: A.ref("hull", "gunwale"),
    inside: A.ref("hull", "inside"),
    seat: A.ref("hull", "seat"),
    top: A.ref("hull", "top"),
  };

  if (params.oars === "fitted") {
    uses["leftOar"] = A.use(makeOar("leftLoom"));
    uses["rightOar"] = A.use(makeOar("rightLoom"));
    joins["leftOar"] = A.hinge(A.ref("hull", "leftOarlock"), A.ref("leftOar", "pin"), [-55, 55]);
    joins["rightOar"] = A.hinge(A.ref("hull", "rightOarlock"), A.ref("rightOar", "pin"), [-55, 55]);
    controls["leftOar"] = { joint: "leftOar" };
    controls["rightOar"] = { joint: "rightOar" };
    controls["leftDip"] = A.ref("leftOar", "dip");
    controls["rightDip"] = A.ref("rightOar", "dip");
    sites["leftGrip"] = A.ref("leftOar", "grip");
    sites["rightGrip"] = A.ref("rightOar", "grip");
    sites["leftTip"] = A.ref("leftOar", "tip");
    sites["rightTip"] = A.ref("rightOar", "tip");
  }

  if (params.kind === "kayak") {
    const brace = (): IAutoMoviePartLeaf =>
      A.leaf({
        element: {
          shape: { type: "box", width: 0.06, height: 0.14, depth: 0.04 },
          material: "plastic",
          weight: { type: "measured", kg: 0.2 },
        },
        ports: { rail: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_Z) },
        sites: {
          foot: {
            frame: partFrame([0, 0, -0.02], PART_FRAMES.Y_TO_NEG_Z),
            surface: { type: "rectangle", width: 0.06, depth: 0.14 },
            material: "plastic",
          },
        },
      });
    uses["leftFootBrace"] = A.use(brace());
    uses["rightFootBrace"] = A.use(brace());
    joins["leftFootSlide"] = A.slide(A.ref("hull", "leftFootTrack"), A.ref("leftFootBrace", "rail"), [0, 0.3]);
    joins["rightFootSlide"] = A.slide(A.ref("hull", "rightFootTrack"), A.ref("rightFootBrace", "rail"), [0, 0.3]);
    controls["leftFootSlide"] = { joint: "leftFootSlide" };
    controls["rightFootSlide"] = { joint: "rightFootSlide" };
    sites["leftFoot"] = A.ref("leftFootBrace", "foot");
    sites["rightFoot"] = A.ref("rightFootBrace", "foot");
  }

  if (params.kind === "doubleScull") {
    const slidingSeat = (): IAutoMoviePartLeaf =>
      A.leaf({
        element: {
          shape: { type: "box", width: 0.28, height: 0.04, depth: 0.22 },
          material: "carbon",
          weight: { type: "measured", kg: 0.8 },
        },
        ports: { rail: partPort([0, -0.02, 0], "base", PART_FRAMES.Y_TO_POS_Z) },
        sites: {
          seat: {
            frame: partFrame([0, 0.02, 0]),
            surface: { type: "rectangle", width: 0.28, depth: 0.22 },
            material: "carbon",
          },
        },
      });
    uses["bowSeat"] = A.use(slidingSeat());
    uses["strokeSeat"] = A.use(slidingSeat());
    uses["bowLeftScull"] = A.use(makeOar("bowLeft"));
    uses["bowRightScull"] = A.use(makeOar("bowRight"));
    uses["strokeLeftScull"] = A.use(makeOar("strokeLeft"));
    uses["strokeRightScull"] = A.use(makeOar("strokeRight"));

    joins["bowSlide"] = A.slide(A.ref("hull", "bowSeatTrack"), A.ref("bowSeat", "rail"), [0, 0.65]);
    joins["strokeSlide"] = A.slide(A.ref("hull", "strokeSeatTrack"), A.ref("strokeSeat", "rail"), [0, 0.65]);
    joins["bowLeftSweep"] = A.hinge(A.ref("hull", "bowLeftOarlock"), A.ref("bowLeftScull", "pin"), [-60, 60]);
    joins["bowRightSweep"] = A.hinge(A.ref("hull", "bowRightOarlock"), A.ref("bowRightScull", "pin"), [-60, 60]);
    joins["strokeLeftSweep"] = A.hinge(A.ref("hull", "strokeLeftOarlock"), A.ref("strokeLeftScull", "pin"), [-60, 60]);
    joins["strokeRightSweep"] = A.hinge(A.ref("hull", "strokeRightOarlock"), A.ref("strokeRightScull", "pin"), [-60, 60]);

    controls["bowSlide"] = { joint: "bowSlide" };
    controls["strokeSlide"] = { joint: "strokeSlide" };
    controls["bowLeftSweep"] = { joint: "bowLeftSweep" };
    controls["bowLeftDip"] = A.ref("bowLeftScull", "dip");
    controls["bowRightSweep"] = { joint: "bowRightSweep" };
    controls["bowRightDip"] = A.ref("bowRightScull", "dip");
    controls["strokeLeftSweep"] = { joint: "strokeLeftSweep" };
    controls["strokeLeftDip"] = A.ref("strokeLeftScull", "dip");
    controls["strokeRightSweep"] = { joint: "strokeRightSweep" };
    controls["strokeRightDip"] = A.ref("strokeRightScull", "dip");

    sites["bowSeat"] = A.ref("bowSeat", "seat");
    sites["strokeSeat"] = A.ref("strokeSeat", "seat");
    sites["bowLeftGrip"] = A.ref("bowLeftScull", "grip");
    sites["bowRightGrip"] = A.ref("bowRightScull", "grip");
    sites["strokeLeftGrip"] = A.ref("strokeLeftScull", "grip");
    sites["strokeRightGrip"] = A.ref("strokeRightScull", "grip");
  }

  if (params.kind === "dinghy" || params.kind === "scenicShip") {
    const rudderLeaf: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: 0.06, height: 0.75, depth: 0.45 },
        material,
        weight: { type: "measured", kg: params.kind === "scenicShip" ? 45 : 4.5 },
      },
      ports: { pintle: partPort([0, 0.3, 0.225], "base") },
      sites: {
        tiller: {
          frame: partFrame([0, 0.375, 0.45]),
          surface: { type: "round", radius: 0.02, thickness: 0.6 },
          material,
        },
      },
    });
    uses["rudder"] = A.use(rudderLeaf);
    joins["rudder"] = A.hinge(A.ref("hull", "rudderMount"), A.ref("rudder", "pintle"), [-40, 40]);
    controls["rudder"] = { joint: "rudder" };
    sites["tiller"] = A.ref("rudder", "tiller");
  }

  if (params.kind === "dinghy") {
    const boomLeaf: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: 0.07, height: 0.07, depth: 2.5 },
        material: "aluminum",
        weight: { type: "measured", kg: 4 },
      },
      ports: { gooseneck: partPort([0, 0, 1.25], "base") },
      sites: {
        clew: {
          frame: partFrame([0, 0, -1.25]),
          surface: { type: "point" },
          material: "aluminum",
        },
      },
    });
    const daggerboard: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: 0.03, height: 1.0, depth: 0.34 },
        material,
        weight: { type: "measured", kg: 5 },
      },
      ports: { slot: partPort([0, 0, 0], "base") },
    });
    uses["boom"] = A.use(boomLeaf);
    uses["daggerboard"] = A.use(daggerboard);
    joins["boom"] = A.hinge(A.ref("hull", "mastStep"), A.ref("boom", "gooseneck"), [-85, 85]);
    joins["daggerboard"] = A.slide(A.ref("hull", "daggerboardSlot"), A.ref("daggerboard", "slot"), [0, 0.7]);
    controls["boom"] = { joint: "boom" };
    controls["daggerboard"] = { joint: "daggerboard" };
    sites["clew"] = A.ref("boom", "clew");
    if (params.jib === "fitted") {
      const jibSheet = A.leaf({
        element: {
          shape: { type: "box", width: 0.02, height: 1.8, depth: 1.1 },
          material: "fabric",
          weight: { type: "measured", kg: 1.5 },
        },
        ports: { tack: partPort([0, -0.9, 0.55], "base") },
      });
      uses["jib"] = A.use(jibSheet);
      joins["jib"] = A.hinge(A.ref("hull", "mastStep"), A.ref("jib", "tack"), [-60, 60]);
      controls["jib"] = { joint: "jib" };
    }
  }

  if (params.kind === "scenicShip") {
    // Bounded steering helm reusing spoked-ring geometry with zero ground rolling bands.
    uses["helm"] =
      params.helm !== undefined
        ? asPartUse(params.helm)
        : A.use(
            declareHelmPart({
              wheel: declareSpokedRingPart({ spokes: 8, outerRadius: 0.45, innerRadius: 0.4 }),
              range: [-720, 720],
            }),
          );
    joins["helmJoin"] = A.fixed(A.ref("hull", "helmMount"), A.ref("helm", "base"));
    controls["helmWheel"] = A.ref("helm", "steer");
    sites["helm"] = A.ref("helm", "grip");
  }

  return A.assemble({
    base: "hull",
    uses,
    joins,
    ports: { base: A.ref("hull", "base") },
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    sites,
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
