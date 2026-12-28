import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import { HUMAN_TRUNK_FORM } from "../profile-loft/limb/HUMAN_TRUNK_FORM";
import { HUMANOID_COSTAL_MARGIN } from "./HUMANOID_COSTAL_MARGIN";
import type { IHumanoidSurfaceRegion } from "./IHumanoidSurfaceRegion";

export const HUMAN_SURFACE_REGION_LIST: readonly IHumanoidSurfaceRegion[] = (() => {
  const head: IHumanoidSurfaceRegion.IStation = {
    type: "station",
    bone: "head",
    toward: "centre",
    share: 0,
  };
  const neck: IHumanoidSurfaceRegion.IStation = {
    type: "station",
    bone: "neck",
    toward: "head",
    share: 0.5,
    frontTangent: true,
  };
  function chest(share: number): IHumanoidSurfaceRegion.IStation {
    return {
      type: "station",
      bone: "chest",
      toward: "neck",
      share,
    };
  }
  function spine(share: number): IHumanoidSurfaceRegion.IStation {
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
  const costal: IHumanoidSurfaceRegion.ILevel = {
    type: "level",
    bone: "spine",
    toward: "chest",
    level: HUMANOID_COSTAL_MARGIN,
    // The trunk drawing counts hips, lumbar and thoracic stations from zero.
    localShare: HUMAN_TRUNK_FORM.swellings.costalArch!.place - 1,
  };
  const table: IHumanoidSurfaceRegion[] = [];
  function add(
    region: string,
    station: IHumanoidSurfaceRegion.IDefinition["station"],
    direction: IHumanoidSurfaceRegion.IDefinition["direction"],
    twin?: string,
  ): void {
    table.push({ region, definition: { station, direction, ...(twin === undefined ? {} : { twin }) } });
  }
  add("crown", head, AutoMovieGeometryVector3.create(0, 1, 0));
  add("forehead", head, AutoMovieGeometryVector3.create(0, 0.45, 1));
  add("face", head, AutoMovieGeometryVector3.create(0, 0, 1));
  add("noseBridge", head, AutoMovieGeometryVector3.create(0, 0.1, 1));
  add("nose", head, AutoMovieGeometryVector3.create(0, -0.15, 1));
  add("mouth", head, AutoMovieGeometryVector3.create(0, -0.4, 1));
  add("chin", head, AutoMovieGeometryVector3.create(0, -0.75, 0.65));
  add("headBack", head, AutoMovieGeometryVector3.create(0, 0, -1));
  add("throat", neck, AutoMovieGeometryVector3.create(0, 0, 1));
  add("nape", neck, AutoMovieGeometryVector3.create(0, 0, -1));
  add("sternum", chest(0.5), AutoMovieGeometryVector3.create(0, 0, 1));
  add("solarPlexus", chest(0), AutoMovieGeometryVector3.create(0, 0, 1));

  // The liver lies under the right lower ribs and the spleen under the
  // left ninth to eleventh, both above the costal margin's lowest point
  // (Moore, Dalley and Agur, Clinically Oriented Anatomy, 7th ed., ch.
  // 2); a strike reaches them through the margin, front and side.
  add("liver", costal, AutoMovieGeometryVector3.create(-0.8, 0, 0.6), "spleen");
  add("spleen", costal, AutoMovieGeometryVector3.create(0.8, 0, 0.6), "liver");
  add("upperBack", chest(0.5), AutoMovieGeometryVector3.create(0, 0, -1));
  // The yoke: the top of the back between the shoulders, behind the
  // neck's base, where a load across both shoulders rests. Its share and
  // its direction are estimates: a little below the neck's joint, so that
  // the ray leaves the thorax and not the neck, and 17 degrees back of
  // straight up, since the trapezius falls backward there.
  add("yoke", { ...chest(0.95), frontTangent: "end" }, AutoMovieGeometryVector3.create(0, 1, -0.3));
  add("abdomen", spine(0.4), AutoMovieGeometryVector3.create(0, 0, 1));
  add("lowerBack", spine(0.4), AutoMovieGeometryVector3.create(0, 0, -1));
  add(
    "groin",
    { type: "station", bone: "hips", toward: "centre", share: 0 },
    AutoMovieGeometryVector3.create(0, -0.6, 0.8),
  );
  for (const [Side, x] of [
    ["Left", 1],
    ["Right", -1],
  ] as const) {
    function s(name: string): string {
      return `${Side.toLowerCase()}${name}`;
    }
    function set(
      name: string,
      definition: IHumanoidSurfaceRegion.IDefinition,
    ): void {
      table.push({
        region: `${name}${Side}`,
        definition,
      });
    }
    set("jaw", {
      station: head,
      direction: AutoMovieGeometryVector3.create(0.7 * x, -0.55, 0.45),
    });
    // The cheek: the zygomatic prominence over the buccal area, at the
    // nose's height (its ray's -0.15). The 40 degrees out from the face's
    // forward ray, tan 40 = 0.84, are an estimate: about half way from the
    // nose to the temple, which lies 73 degrees out.
    set("cheek", {
      station: head,
      direction: AutoMovieGeometryVector3.create(0.84 * x, -0.15, 1),
    });
    set("temple", {
      station: head,
      direction: AutoMovieGeometryVector3.create(x, 0.25, 0.3),
    });
    set("ear", {
      station: head,
      direction: AutoMovieGeometryVector3.create(x, 0, 0),
    });
    set("neck", {
      station: neck,
      direction: AutoMovieGeometryVector3.create(x, 0, 0),
    });
    set("chest", {
      station: chest(0.55),
      direction: AutoMovieGeometryVector3.create(0.45 * x, 0, 1),
    });
    // Paired dorsal supports lie opposite the pectoral stations. Keep
    // upperBack for one contact on the thoracic midline. Each starts halfway
    // from the spine to the rim of its side, so it follows the breadth there.
    set("back", {
      station: chest(0.55),
      beside: { toward: AutoMovieGeometryVector3.create(x, 0, 0), share: 0.5 },
      direction: AutoMovieGeometryVector3.create(0, 0, -1),
    });
    set("ribs", {
      station: costal,
      direction: AutoMovieGeometryVector3.create(x, 0, 0.15),
    });

    // The kidney lies behind the lowest ribs, from the twelfth thoracic to
    // the third lumbar vertebra (Moore, Dalley and Agur, ch. 2), so the
    // flank at the costal margin's height is over it.
    set("kidney", {
      station: costal,
      direction: AutoMovieGeometryVector3.create(0.6 * x, 0, -0.8),
    });
    set("hip", {
      station: {
        type: "station",
        bone: s("UpperLeg"),
        toward: s("LowerLeg"),
        share: 0,
      },
      direction: AutoMovieGeometryVector3.create(x, 0, 0),
    });
    // The top of the shoulder over the acromion, on the thorax's collider
    // at nine tenths of the way from the chest's joint to the shoulder's,
    // facing up and a little out along the trapezius' slope. Both numbers
    // are estimates: the acromion lies just inside the shoulder's joint,
    // and 17 degrees out is a gentle slope. The place rides the thorax and
    // not the upper arm, since a hanging arm would turn it to the arm's
    // outer side.
    set("shoulder", {
      station: {
        type: "station",
        bone: "chest",
        toward: s("UpperArm"),
        share: 0.9,
      },
      direction: AutoMovieGeometryVector3.create(0.3 * x, 1, 0),
    });
    set("upperArm", {
      station: {
        type: "station",
        bone: s("UpperArm"),
        toward: s("LowerArm"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(0, 1, 0),
    });
    set("upperArmFront", {
      station: {
        type: "station",
        bone: s("UpperArm"),
        toward: s("LowerArm"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(0, 0, 1),
    });
    set("upperArmInner", {
      station: {
        type: "station",
        bone: s("UpperArm"),
        toward: s("LowerArm"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(0, -1, 0),
    });
    set("elbow", {
      station: {
        type: "station",
        bone: s("LowerArm"),
        toward: s("Hand"),
        share: 0,
      },
      direction: AutoMovieGeometryVector3.create(0, 0, -1),
    });
    set("forearm", {
      station: {
        type: "station",
        bone: s("LowerArm"),
        toward: s("Hand"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(0, 1, 0),
    });
    set("wrist", {
      station: {
        type: "station",
        bone: s("LowerArm"),
        toward: s("Hand"),
        share: 0.95,
      },
      direction: AutoMovieGeometryVector3.create(0, 1, 0),
    });
    set("pocketFront", {
      station: {
        type: "station",
        bone: s("UpperLeg"),
        toward: s("LowerLeg"),
        share: 0.15,
      },
      direction: AutoMovieGeometryVector3.create(0.35 * x, 0, 1),
    });
    set("handBack", {
      station: {
        type: "station",
        bone: s("Hand"),
        toward: s("MiddleProximal"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(0, 1, 0),
    });
    set("thighFront", {
      station: {
        type: "station",
        bone: s("UpperLeg"),
        toward: s("LowerLeg"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(0, 0, 1),
    });
    set("thighOuter", {
      station: {
        type: "station",
        bone: s("UpperLeg"),
        toward: s("LowerLeg"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(x, 0, 0),
    });
    set("thighInner", {
      station: {
        type: "station",
        bone: s("UpperLeg"),
        toward: s("LowerLeg"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(-x, 0, 0),
    });
    set("knee", {
      station: {
        type: "station",
        bone: s("LowerLeg"),
        toward: s("Foot"),
        share: 0,
      },
      direction: AutoMovieGeometryVector3.create(0, 0, 1),
    });
    set("shin", {
      station: {
        type: "station",
        bone: s("LowerLeg"),
        toward: s("Foot"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(0, 0, 1),
    });
    set("calf", {
      station: {
        type: "station",
        bone: s("LowerLeg"),
        toward: s("Foot"),
        share: 0.35,
      },
      direction: AutoMovieGeometryVector3.create(0, 0, -1),
    });
    set("footTop", {
      station: {
        type: "station",
        bone: s("Foot"),
        toward: s("Toes"),
        share: 0.5,
      },
      direction: AutoMovieGeometryVector3.create(0, 1, 0),
    });
  }
  return table;
})();
