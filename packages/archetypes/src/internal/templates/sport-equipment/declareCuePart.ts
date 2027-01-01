import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a pool cue with pro-taper shaft, hollow shaft collar, density weights and finish details. */
export function declareCuePart(input: {
  readonly butt?: M;
  readonly tip?: M;
  readonly length?: M;
  readonly buttLength?: M;
  readonly joint?: M;
  readonly collar?: M;
  readonly pin?: M;
  readonly taper?: M;
  readonly ferrule?: M;
  readonly leather?: M;
  readonly massKg?: M;
  readonly buttSize?: "standard" | "skinny" | "average";
  readonly shaft?: "11.5mm" | "12mm" | "12.5mm" | "13mm";
  readonly piece?: "whole" | "butt" | "shaft";
  readonly colors?: Readonly<Partial<Record<"butt" | "joint" | "pin" | "shaft" | "ferrule" | "tip", string>>>;
} = {}): IAutoMoviePartAssembly {
  const piece = input.piece ?? "whole";
  const colors = { butt: "#3b2414", joint: "#b9bcc2", pin: "#d5b45a", shaft: "#e8d8b8", ferrule: "#f3efe4", tip: "#3d5a86", ...input.colors };
  const length = input.length ?? 58 * AutoMovieArchetypeUnits.INCH;
  const buttLength = input.buttLength ?? 29 * AutoMovieArchetypeUnits.INCH;
  const joint = input.joint ?? 0.0215;
  const collar = input.collar ?? 0.02;
  const pin = input.pin ?? 0.008;
  const taper = input.taper ?? 0.3;
  const ferrule = input.ferrule ?? 0.019;
  const leather = input.leather ?? 0.006;
  const butt = AutoMovieArchetypeMeasure.product([0.5, input.butt ?? (input.buttSize === "skinny" ? 0.030607 : input.buttSize === "average" ? 0.032893 : 0.03175)]);
  const tip = AutoMovieArchetypeMeasure.product([0.5, input.tip ?? ({ "11.5mm": 0.0115, "12mm": 0.012, "12.5mm": 0.0125, "13mm": 0.013 } as const)[input.shaft ?? "13mm"]]);
  const neck = AutoMovieArchetypeMeasure.product([0.5, joint]);
  const bolt = AutoMovieArchetypeMeasure.product([0.5, pin]);
  const leatherAt = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(length, buttLength), leather);
  const ferruleAt = AutoMovieArchetypeMeasure.difference(leatherAt, ferrule);
  const thinAt = AutoMovieArchetypeMeasure.difference(ferruleAt, taper);
  const shaftSpan = AutoMovieArchetypeMeasure.difference(ferruleAt, collar);
  const gripSpan = AutoMovieArchetypeMeasure.difference(buttLength, collar);
  const taperLeft = AutoMovieArchetypeMeasure.greatest([
    0,
    AutoMovieArchetypeMeasure.difference(
      1,
      AutoMovieArchetypeMeasure.ratio(
        AutoMovieArchetypeMeasure.product([0.5, shaftSpan]),
        AutoMovieArchetypeMeasure.difference(thinAt, collar),
      ),
    ),
  ]);
  const whole = input.massKg ?? (piece === "whole" ? 19.5 * AutoMovieArchetypeUnits.OUNCE : undefined);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const steelWeight = AutoMovieArchetypeMatter.weighed("steel").weight;
  const mapleWeight = AutoMovieArchetypeMatter.weighed("maple").weight;
  const absWeight = AutoMovieArchetypeMatter.weighed("abs").weight;
  const leatherWeight = AutoMovieArchetypeMatter.weighed("leather").weight;
  const allocated = { type: "allocated" as const };

  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {};
  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>> = {};

  const add = (
    name: string,
    fromX: M,
    leaf: IAutoMoviePartLeaf,
  ) => {
    const mountName = `${name}Mount`;
    ports[mountName] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([fromX, butt, 0], SPORT_FRAMES.Y_TO_POS_X_ROLL),
      "support",
    );
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", mountName),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };

  if (piece !== "shaft") {
    add("butt", AutoMovieArchetypeMeasure.product([-1, buttLength]), AutoMovieArchetypeTurned.solid({
      matter: { material: "wood", color: colors.butt, weight: whole === undefined ? mapleWeight : allocated },
      stations: [{ y: 0, radius: butt }, { y: gripSpan, radius: neck }],
    }));
    add("buttCollar", AutoMovieArchetypeMeasure.product([-1, collar]), AutoMovieArchetypeTurned.solid({
      matter: { material: "steel", color: colors.joint, weight: steelWeight },
      stations: [{ y: 0, radius: neck }, { y: collar, radius: neck }],
      drawing: SPORT_DRAWINGS.cueCollar,
    }));
    add("pin", 0, AutoMovieArchetypeTurned.solid({
      matter: { material: "steel", color: colors.pin, weight: steelWeight },
      stations: [{ y: 0, radius: bolt }, { y: collar, radius: bolt }],
      drawing: SPORT_DRAWINGS.cuePin,
    }));
    const buttGrip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.quaternion(
        [AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.sum([buttLength, collar])]), butt, 0],
        SPORT_FRAMES.Y_TO_POS_Z,
      ),
      length: gripSpan,
      radius: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([butt, neck])]),
    });
    sites.buttGrip = buttGrip;
    ports.buttGrip = AutoMovieArchetypeLocalFrame.port(buttGrip.frame, "support");
  }

  if (piece !== "butt") {
    add("shaftCollar", 0, AutoMovieArchetypeTurned.solid({
      matter: { material: "steel", color: colors.joint, weight: steelWeight },
      stations: [{ y: 0, radius: neck, bore: bolt }, { y: collar, radius: neck, bore: bolt }],
      drawing: SPORT_DRAWINGS.cueCollar,
    }));
    add("shaft", collar, AutoMovieArchetypeTurned.solid({
      matter: { material: "wood", color: colors.shaft, weight: piece === "shaft" && whole !== undefined ? allocated : mapleWeight },
      stations: [
        { y: 0, radius: neck },
        { y: AutoMovieArchetypeMeasure.difference(thinAt, collar), radius: tip },
        { y: shaftSpan, radius: tip },
      ],
    }));
    add("ferrule", ferruleAt, AutoMovieArchetypeTurned.solid({
      matter: { material: "plastic", color: colors.ferrule, weight: absWeight },
      stations: [{ y: 0, radius: tip }, { y: ferrule, radius: tip }],
    }));
    add("tip", leatherAt, AutoMovieArchetypeTurned.solid({
      matter: { material: "leather", color: colors.tip, weight: leatherWeight },
      stations: [{ y: 0, radius: tip }, { y: leather, radius: tip }],
      drawing: SPORT_DRAWINGS.cueTip,
    }));
    const shaftGrip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.quaternion(
        [AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([collar, ferruleAt])]), butt, 0],
        SPORT_FRAMES.Y_TO_POS_Z,
      ),
      length: shaftSpan,
      radius: AutoMovieArchetypeMeasure.sum([tip, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(neck, tip), taperLeft])]),
    });
    const tipSite = AutoMovieArchetypeContact.round({
      frame: AutoMovieArchetypeLocalFrame.quaternion(
        [AutoMovieArchetypeMeasure.difference(length, buttLength), butt, 0],
        SPORT_FRAMES.Y_TO_POS_X,
      ),
      radius: tip,
    });
    sites.shaftGrip = shaftGrip;
    sites.tip = tipSite;
    ports.shaftGrip = AutoMovieArchetypeLocalFrame.port(shaftGrip.frame, "support");
    ports.tip = AutoMovieArchetypeLocalFrame.port(tipSite.frame, "support");
  }

  const frame = AutoMovieArchetypePart.frame(ports, sites);
  const exported = Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("frame", name)]));
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...exported },
    sites: exported,
    ...(whole === undefined ? {} : { totalKg: whole }),
  });
}
