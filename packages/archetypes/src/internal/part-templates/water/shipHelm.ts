import type { AutoMovieArchetypeScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartJoint } from "../mechanism/IPartJoint";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { roundContact } from "../mechanism/roundContact";
import { spokedWheel } from "../mechanism/spokedWheel";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import type { IShipOutfit } from "./IShipOutfit";
import type { ShipSize } from "./ShipSize";

/**
 * What turns a ship: a wheel on a pedestal with a rudder astern, or a steering oar over the
 * starboard quarter with its tiller inboard.
 *
 * A positive turn of either brings the blade's trailing edge, and with it the ship, toward port.
 */
export function shipHelm(
  helm: AutoMovieArchetypeScenicShip.IForm["helm"],
  size: ShipSize,
  build: AutoMovieArchetypeScenicShip.IBuild,
): IShipOutfit {
  return helm === "oar" ? steeringOar(size, build) : wheelAndRudder(size, build);
}

/** The standing area of the helmsman, who faces ahead. */
function stand(x: PartMeasure, size: ShipSize, area: AutoMovieArchetypeScenicShip.IBuild["stand"]): IPartContact {
  return padContact([area.width, area.depth], [x, size.freeboard, size.helmAt], facing("+y"));
}

/** The upright hinge of a blade. */
function hung(at: PartPoint, size: ShipSize): Omit<IPartJoint, "drive"> {
  return {
    type: "hinge",
    at,
    turn: facing("-y", "-z"),
    range: [times(-1, size.rudderTurn), size.rudderTurn],
    home: 0,
  };
}

function wheelAndRudder(size: ShipSize, build: AutoMovieArchetypeScenicShip.IBuild): IShipOutfit {
  const { helm, rudder } = build;
  const { freeboard, draft, rudderStock, rudderLength, pedestalDepth } = size;
  const pedestal: PartMeasure = plus(size.helmAt, size.helmAhead);
  const tall: PartMeasure = plus(size.helmHeight, build.pedestalRise);
  const axis: PartMeasure = plus(freeboard, size.helmHeight);
  const face: PartMeasure = minus(pedestal, times(0.5, pedestalDepth));
  // Just aft of the pedestal, with its axle toward the helmsman.
  const middle: PartPoint = [0, axis, minus(face, times(0.5, helm.hubLength))];
  const aft = facing("-z");
  const radius: PartMeasure = times(0.5, size.helmWheel);
  const thick: PartMeasure = plus(helm.tyre, helm.rim);
  const stern: PartMeasure = times(-0.5, size.length);
  const stock: PartMeasure = minus(stern, plus(rudderStock, rudder.gap));
  return {
    solids: {
      helmPedestal: boxSolid(
        "oak",
        [size.pedestalWidth, tall, pedestalDepth],
        [0, plus(freeboard, times(0.5, tall)), pedestal],
        BY_VOLUME,
      ),
      helmAxle: tubeSolid("steel", [helm.axle, 0], helm.hubLength, [0, axis, face], {
        ...BY_VOLUME,
        turn: aft,
      }),
      // The arms hold the stock to the stern.
      ...Object.fromEntries(
        rudder.arms.map((depth, arm): [string, IPartSolid] => [
          `rudderArm${arm}`,
          tubeSolid("steel", [rudder.arm, 0], rudder.gap, [0, product(times(-1, depth), draft), stern], {
            ...BY_VOLUME,
            turn: aft,
          }),
        ]),
      ),
    },
    sites: { helm: stand(0, size, build.stand) },
    members: {
      helmWheel: {
        // Counterclockwise for the helmsman.
        joint: {
          type: "hinge",
          at: middle,
          turn: aft,
          range: [times(-1, size.wheelTurn), size.wheelTurn],
          home: 0,
        },
        solids: spokedWheel("z", {
          centre: middle,
          radius,
          build: helm,
          materials: { tyre: "oak", rim: "oak", spoke: "oak" },
          weights: { tyre: BY_VOLUME.weight, rim: BY_VOLUME.weight, spoke: BY_VOLUME.weight },
        }),
        sites: { helmRim: roundContact(minus(radius, times(0.5, thick)), middle, aft, thick) },
      },
      rudder: {
        joint: { ...hung([0, 0, stock], size), drive: "follower" },
        solids: {
          blade: boxSolid(
            "oak",
            [size.rudderThickness, draft, rudderLength],
            [0, times(-0.5, draft), minus(stock, times(0.5, rudderLength))],
            BY_VOLUME,
          ),
          stock: barSolid(
            "steel",
            [rudderStock, 0],
            [0, times(-1, draft), stock],
            [0, times(0.5, freeboard), stock],
            BY_VOLUME,
          ),
        },
        ports: { rudderEdge: { at: [0, times(-0.5, draft), minus(stock, rudderLength)] } },
      },
    },
    pairs: [],
  };
}

function steeringOar(size: ShipSize, build: AutoMovieArchetypeScenicShip.IBuild): IShipOutfit {
  const { steeringOar: oar, rudder } = build;
  const { freeboard, draft, rudderStock, rudderLength, gripLength } = size;
  const side: PartMeasure = times(0.5, size.beam);
  const z: PartMeasure = plus(size.helmAt, size.helmAhead);
  const stock: PartMeasure = times(-1, plus(side, rudderStock, oar.gap));
  const surface: PartMeasure = plus(stock, rudderStock);
  const end: PartMeasure = plus(stock, size.tiller);
  const hand: PartMeasure = minus(end, times(0.5, gripLength));
  const top: PartMeasure = plus(freeboard, size.helmHeight);
  const tall: PartMeasure = times(oar.blade, draft);
  const tiller: PartMeasure = minus(top, rudderStock);
  const radius: PartMeasure = times(0.5, size.tillerDiameter);
  const trail: PartMeasure = minus(z, rudderLength);
  const blade: PartMeasure = minus(times(0.5, tall), draft);
  const arm = (from: PartMeasure, y: PartMeasure): IPartSolid =>
    tubeSolid("steel", [rudder.arm, 0], minus(from, surface), [from, y, z], {
      ...BY_VOLUME,
      turn: facing("-x"),
    });
  return {
    // Two arms hold the stock off the side of the ship.
    solids: {
      rudderArm0: arm(times(-0.5, size.waterline), times(oar.lowerArm, freeboard)),
      rudderArm1: arm(minus(oar.upperArm, side), minus(freeboard, oar.upperArm)),
    },
    sites: { helm: stand(hand, size, build.stand) },
    members: {
      rudder: {
        joint: hung([stock, 0, z], size),
        solids: {
          // Under water, on the aft side of the stock.
          blade: boxSolid(
            "oak",
            [size.rudderThickness, tall, rudderLength],
            [stock, blade, minus(z, times(0.5, rudderLength))],
            BY_VOLUME,
          ),
          stock: barSolid(
            "oak",
            [rudderStock, 0],
            [stock, times(-1, draft), z],
            [stock, top, z],
            BY_VOLUME,
          ),
          tiller: tubeSolid("oak", [radius, 0], size.tiller, [stock, tiller, z], {
            ...BY_VOLUME,
            turn: facing("+x"),
          }),
        },
        sites: {
          tiller: gripContact(gripLength, radius, [hand, tiller, z], facing("+y", "+x")),
        },
        ports: { rudderEdge: { at: [stock, blade, trail] } },
      },
    },
    pairs: [],
  };
}
