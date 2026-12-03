import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaceRegions,
  IAutoMovieHumanoidSurfaceRegionsLevel,
  IAutoMovieHumanoidSurfaceRegionsStation,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieHumanoidSurfaceRegionsData } from "./internal/AutoMovieHumanoidSurfaceRegionsData";

/**
 * The definitions of the anatomical regions a humanoid's surfaces resolve
 * (`resolveAutoMovieHumanoidSurfaces`): each region's station on a bone's
 * segment and its outward direction in the rest frame, the ray that finds its
 * point on the colliders.
 */
export namespace AutoMovieEngineHumanoidSurfaceRegions {
  /** One region and its definition. */
  export interface IRegion {
    /** The region. */
    region: AutoMovieHumanoidRegion;

    /** Its station and outward direction. */
    definition: IAutoMovieHumanoidSurfaceRegions.IDefinition;
  }

  /**
   * Every region with its definition, in order, both sides from one list: +X is
   * the body's left.
   */
  export const LIST: readonly IRegion[] = (() => {
    const head: IAutoMovieHumanoidSurfaceRegionsStation = {
      type: "station",
      bone: "head",
      toward: "centre",
      share: 0,
    };
    const neck: IAutoMovieHumanoidSurfaceRegionsStation = {
      type: "station",
      bone: "neck",
      toward: "head",
      share: 0.5,
    };
    function chest(share: number): IAutoMovieHumanoidSurfaceRegionsStation {
      return {
        type: "station",
        bone: "chest",
        toward: "neck",
        share,
      };
    }
    function spine(share: number): IAutoMovieHumanoidSurfaceRegionsStation {
      return {
        type: "station",
        bone: "spine",
        toward: "chest",
        share,
      };
    }

    // The lower rib cage: the costal margin's lowest point, the tenth rib,
    // which a body kick, a hook to the liver or a punch to the kidney lands
    // on or just above. The rig's spine runs from the omphalion to the
    // xiphion, so the margin lies on it, at the tenth rib's height.
    const costal: IAutoMovieHumanoidSurfaceRegionsLevel = {
      type: "level",
      bone: "spine",
      toward: "chest",
      level: AutoMovieHumanoidSurfaceRegionsData.COSTAL_MARGIN,
    };
    const table: IRegion[] = [];
    function add(
      region: AutoMovieHumanoidRegion,
      station: IAutoMovieHumanoidSurfaceRegions.IDefinition["station"],
      direction: IAutoMovieHumanoidSurfaceRegions.IDefinition["direction"],
    ): void {
      table.push({ region, definition: { station, direction } });
    }
    add("crown", head, AutoMovieEngineVector3.create(0, 1, 0));
    add("forehead", head, AutoMovieEngineVector3.create(0, 0.45, 1));
    add("face", head, AutoMovieEngineVector3.create(0, 0, 1));
    add("noseBridge", head, AutoMovieEngineVector3.create(0, 0.1, 1));
    add("nose", head, AutoMovieEngineVector3.create(0, -0.15, 1));
    add("mouth", head, AutoMovieEngineVector3.create(0, -0.4, 1));
    add("chin", head, AutoMovieEngineVector3.create(0, -0.75, 0.65));
    add("headBack", head, AutoMovieEngineVector3.create(0, 0, -1));
    add("throat", neck, AutoMovieEngineVector3.create(0, 0, 1));
    add("nape", neck, AutoMovieEngineVector3.create(0, 0, -1));
    add("sternum", chest(0.5), AutoMovieEngineVector3.create(0, 0, 1));
    add("solarPlexus", chest(0), AutoMovieEngineVector3.create(0, 0, 1));

    // The liver lies under the right lower ribs and the spleen under the
    // left ninth to eleventh, both above the costal margin's lowest point
    // (Moore, Dalley and Agur, Clinically Oriented Anatomy, 7th ed., ch.
    // 2); a strike reaches them through the margin, front and side.
    add("liver", costal, AutoMovieEngineVector3.create(-0.8, 0, 0.6));
    add("spleen", costal, AutoMovieEngineVector3.create(0.8, 0, 0.6));
    add("upperBack", chest(0.5), AutoMovieEngineVector3.create(0, 0, -1));
    // The yoke: the top of the back between the shoulders, behind the
    // neck's base, where a shoulder-ride's rider sits and a yoke or a
    // carried pole rests; on the thorax's collider near the neck, facing up
    // and a little back along the trapezius (provisional).
    add("yoke", chest(0.95), AutoMovieEngineVector3.create(0, 1, -0.3));
    add("abdomen", spine(0.4), AutoMovieEngineVector3.create(0, 0, 1));
    add("lowerBack", spine(0.4), AutoMovieEngineVector3.create(0, 0, -1));
    add(
      "groin",
      { type: "station", bone: "hips", toward: "centre", share: 0 },
      AutoMovieEngineVector3.create(0, -0.6, 0.8),
    );
    for (const [Side, x] of [
      ["Left", 1],
      ["Right", -1],
    ] as const) {
      function s(name: string): AutoMovieHumanoidBone {
        return `${Side.toLowerCase()}${name}` as AutoMovieHumanoidBone;
      }
      function set(
        name: string,
        definition: IAutoMovieHumanoidSurfaceRegions.IDefinition,
      ): void {
        table.push({
          region: `${name}${Side}` as AutoMovieHumanoidRegion,
          definition,
        });
      }
      set("jaw", {
        station: head,
        direction: AutoMovieEngineVector3.create(0.7 * x, -0.55, 0.45),
      });
      // The cheek: the zygomatic prominence over the buccal area, at the
      // nose's height (its ray's -0.15) and 40 degrees out from the face's
      // forward ray, tan 40 = 0.84 (provisional).
      set("cheek", {
        station: head,
        direction: AutoMovieEngineVector3.create(0.84 * x, -0.15, 1),
      });
      set("temple", {
        station: head,
        direction: AutoMovieEngineVector3.create(x, 0.25, 0.3),
      });
      set("ear", {
        station: head,
        direction: AutoMovieEngineVector3.create(x, 0, 0),
      });
      set("neck", {
        station: neck,
        direction: AutoMovieEngineVector3.create(x, 0, 0),
      });
      set("chest", {
        station: chest(0.55),
        direction: AutoMovieEngineVector3.create(0.45 * x, 0, 1),
      });
      set("ribs", {
        station: costal,
        direction: AutoMovieEngineVector3.create(x, 0, 0.15),
      });

      // The kidney lies behind the lowest ribs, from the twelfth thoracic to
      // the third lumbar vertebra (Moore, Dalley and Agur, ch. 2), so the
      // flank at the costal margin's height is over it.
      set("kidney", {
        station: costal,
        direction: AutoMovieEngineVector3.create(0.6 * x, 0, -0.8),
      });
      set("hip", {
        station: {
          type: "station",
          bone: s("UpperLeg"),
          toward: s("LowerLeg"),
          share: 0,
        },
        direction: AutoMovieEngineVector3.create(x, 0, 0),
      });
      // The top of the shoulder over the acromion, on the thorax's collider
      // at nine tenths of the way from the chest's joint to the shoulder's,
      // facing up and a little out along the trapezius' slope
      // (provisional). It rode the upper arm's capsule before; with the arm
      // hanging, that point and its normal turned to the arm's outer side.
      set("shoulder", {
        station: {
          type: "station",
          bone: "chest",
          toward: s("UpperArm"),
          share: 0.9,
        },
        direction: AutoMovieEngineVector3.create(0.3 * x, 1, 0),
      });
      set("upperArm", {
        station: {
          type: "station",
          bone: s("UpperArm"),
          toward: s("LowerArm"),
          share: 0.5,
        },
        direction: AutoMovieEngineVector3.create(0, 1, 0),
      });
      set("elbow", {
        station: {
          type: "station",
          bone: s("LowerArm"),
          toward: s("Hand"),
          share: 0,
        },
        direction: AutoMovieEngineVector3.create(0, 0, -1),
      });
      set("forearm", {
        station: {
          type: "station",
          bone: s("LowerArm"),
          toward: s("Hand"),
          share: 0.5,
        },
        direction: AutoMovieEngineVector3.create(0, 1, 0),
      });
      set("wrist", {
        station: {
          type: "station",
          bone: s("LowerArm"),
          toward: s("Hand"),
          share: 0.95,
        },
        direction: AutoMovieEngineVector3.create(0, 1, 0),
      });
      set("pocketFront", {
        station: {
          type: "station",
          bone: s("UpperLeg"),
          toward: s("LowerLeg"),
          share: 0.15,
        },
        direction: AutoMovieEngineVector3.create(0.35 * x, 0, 1),
      });
      set("handBack", {
        station: {
          type: "station",
          bone: s("Hand"),
          toward: s("MiddleProximal"),
          share: 0.5,
        },
        direction: AutoMovieEngineVector3.create(0, 1, 0),
      });
      set("thighFront", {
        station: {
          type: "station",
          bone: s("UpperLeg"),
          toward: s("LowerLeg"),
          share: 0.5,
        },
        direction: AutoMovieEngineVector3.create(0, 0, 1),
      });
      set("thighOuter", {
        station: {
          type: "station",
          bone: s("UpperLeg"),
          toward: s("LowerLeg"),
          share: 0.5,
        },
        direction: AutoMovieEngineVector3.create(x, 0, 0),
      });
      set("thighInner", {
        station: {
          type: "station",
          bone: s("UpperLeg"),
          toward: s("LowerLeg"),
          share: 0.5,
        },
        direction: AutoMovieEngineVector3.create(-x, 0, 0),
      });
      set("knee", {
        station: {
          type: "station",
          bone: s("LowerLeg"),
          toward: s("Foot"),
          share: 0,
        },
        direction: AutoMovieEngineVector3.create(0, 0, 1),
      });
      set("shin", {
        station: {
          type: "station",
          bone: s("LowerLeg"),
          toward: s("Foot"),
          share: 0.5,
        },
        direction: AutoMovieEngineVector3.create(0, 0, 1),
      });
      set("calf", {
        station: {
          type: "station",
          bone: s("LowerLeg"),
          toward: s("Foot"),
          share: 0.35,
        },
        direction: AutoMovieEngineVector3.create(0, 0, -1),
      });
      set("footTop", {
        station: {
          type: "station",
          bone: s("Foot"),
          toward: s("Toes"),
          share: 0.5,
        },
        direction: AutoMovieEngineVector3.create(0, 1, 0),
      });
    }
    return table;
  })();

  /** Every region's definition, as a field of its name. */
  export const TABLE: Readonly<
    Partial<
      Record<
        AutoMovieHumanoidRegion,
        IAutoMovieHumanoidSurfaceRegions.IDefinition
      >
    >
  > = Object.fromEntries(
    LIST.map(
      ({
        region,
        definition,
      }: IRegion): [
        string,
        IAutoMovieHumanoidSurfaceRegions.IDefinition,
      ] => [region, definition],
    ),
  );
}
