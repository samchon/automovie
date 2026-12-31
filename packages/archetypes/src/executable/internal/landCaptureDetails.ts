import type { IAutoMovieModelDeclaration, IAutoMoviePartUse } from "@automovie/interface";

import type { IArchetypeCase } from "../cases/IArchetypeCase";
import { CART_INPUTS } from "../cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../cases/internal/CART_SPECIMENS";
import type { IArchetypeFamily } from "../cases/internal/IArchetypeFamily";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCarriage } from "../../templates/vehicles/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "../../templates/vehicles/AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot } from "../../templates/vehicles/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeDragged } from "../../templates/vehicles/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeHorseCart } from "../../templates/vehicles/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber } from "../../templates/vehicles/AutoMovieArchetypeLimber";
import { AutoMovieArchetypeLugWrench } from "../../templates/vehicles/AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeRickshaw } from "../../templates/vehicles/AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeServiceJack } from "../../templates/vehicles/AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel } from "../../templates/vehicles/AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeShoppingTrolley } from "../../templates/vehicles/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon } from "../../templates/vehicles/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelFastener } from "../../templates/vehicles/AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub } from "../../templates/vehicles/AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelbarrow } from "../../templates/vehicles/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeWheelchair } from "../../templates/vehicles/AutoMovieArchetypeWheelchair";

type DetailOptions = Pick<IAutoMoviePartUse, "detail">;

interface ISpecimen {
  readonly create: (options: DetailOptions) => IAutoMovieModelDeclaration | IAutoMoviePartUse;
  readonly state?: IArchetypeCase.IBase["state"];
}

/** Keep the seed-one catalog views and pair both surfaces at each moving pose. */
export function landCaptureDetails(
  families: Readonly<Record<string, IArchetypeFamily>>,
): Readonly<Record<string, ISpecimen>> {
  const paired: Record<string, ISpecimen> = {};
  for (const [name, family] of Object.entries(families))
    if (name.startsWith("AutoMovieArchetypeCart/"))
      paired[name.replace("/", "-")] = {
        create: (options: DetailOptions): IAutoMovieModelDeclaration => family.create({ ...options }, 1),
      };

  /** The first sample is the specimen's own rest pose. */
  function add(name: string, create: ISpecimen["create"], middle?: ISpecimen["state"], end?: ISpecimen["state"]): void {
    const key: string = `AutoMovieArchetype${name}`;
    paired[key] = { create };
    if (middle) paired[`${key}-middle`] = { create, state: middle };
    if (end) paired[`${key}-end`] = { create, state: end };
  }

  const withSeed = (part: Parameters<typeof AutoMovieArchetypePart.use>[0], options: DetailOptions, seed?: number): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(part, seed === undefined ? { ...options } : { ...options, seed });

  const middle: ISpecimen["state"] = { leftSpin: [180], rightSpin: [180] };
  const end: ISpecimen["state"] = { leftSpin: [360], rightSpin: [360] };
  const measured = { measurements: CART_SPECIMENS };
  add("Cart-own", (options) => withSeed(AutoMovieArchetypeCart.part({
    kind: "own", carrier: { axles: 1, body: "bed", draught: "hands" },
    mass: 40, wheelDiameter: 0.7, track: 1.1, length: 1.2, width: 0.7, bedDepth: 0.25,
    gripHeight: 0.9, gripLength: 0.3, shaftSpacing: 0.55, shaftLength: 0.9,
  }), options), middle, end);
  add("HorseCart", (options) =>
    withSeed(AutoMovieArchetypeHorseCart.part({ ...CART_INPUTS.cart, ...measured }), options, 7), middle, end);
  add("Chariot", (options) =>
    withSeed(AutoMovieArchetypeChariot.part({ ...CART_INPUTS.chariot }), options, 7), middle, end);
  add("Rickshaw", (options) =>
    withSeed(AutoMovieArchetypeRickshaw.part({ ...CART_INPUTS.rickshaw, ...measured }), options, 7), middle, end);
  add("Carriage", (options) =>
    withSeed(AutoMovieArchetypeCarriage.part({ ...CART_INPUTS.carriage, ...measured }), options, 7),
    { leftDoor: [45], rightDoor: [45], frontAxle: [20] }, { leftDoor: [90], rightDoor: [90], frontAxle: [40] });
  add("Limber", (options) =>
    withSeed(AutoMovieArchetypeLimber.part({}), options, 7), { ...middle, chest: [45] }, { ...end, chest: [90] });
  add("Wagon", (options) =>
    withSeed(AutoMovieArchetypeWagon.part({}), options, 7), { frontLeftSpin: [180], rearLeftSpin: [180] }, { frontLeftSpin: [360], rearLeftSpin: [360] });
  add("ShoppingTrolley", (options) =>
    withSeed(AutoMovieArchetypeShoppingTrolley.part({ ...CART_INPUTS.trolley }), options, 7),
    { frontLeftSwivel: [90], frontLeftSpin: [180] }, { frontLeftSwivel: [180], frontLeftSpin: [360] });
  add("Wheelbarrow", (options) =>
    withSeed(AutoMovieArchetypeWheelbarrow.part({ ...CART_INPUTS.wheelbarrow }), options, 7), { wheelSpin: [180] }, { wheelSpin: [360] });

  for (const kind of ["selfPropelled", "transport"] as const)
    add(`Wheelchair-${kind}`, (options) =>
      withSeed(AutoMovieArchetypeWheelchair.part({ kind, swingAwayFootplates: true }), options, 1),
      { ...middle, footplateHingeLeft: [45], footplateHingeRight: [45] },
      { ...end, footplateHingeLeft: [90], footplateHingeRight: [90] });
  const implementsByKind: readonly AutoMovieArchetypeDragged.IPartParams[] = [
    { kind: "log", ...AutoMovieArchetypeDragged.REFERENCE.log },
    { kind: "harrow", ...AutoMovieArchetypeDragged.REFERENCE.harrow },
    { kind: "plough", ...AutoMovieArchetypeDragged.REFERENCE.plough },
    { kind: "sledge", ...AutoMovieArchetypeDragged.REFERENCE.sledge },
  ];
  for (const params of implementsByKind)
    add(`Dragged-${params.kind}`, (options) =>
      withSeed(AutoMovieArchetypeDragged.part(params), options));

  add("WheelHub", (options) =>
    withSeed(AutoMovieArchetypeWheelHub.part({ ...AutoMovieArchetypeWheelHub.REFERENCE }), options), { spin: [90] }, { spin: [180] });
  add("WheelFastener", (options) =>
    withSeed(AutoMovieArchetypeWheelFastener.part({ ...AutoMovieArchetypeWheelFastener.REFERENCE }), options), { turn: [45] }, { turn: [90] });
  add("LugWrench", (options) =>
    withSeed(AutoMovieArchetypeLugWrench.part({ ...AutoMovieArchetypeLugWrench.REFERENCE }), options));
  add("ServiceWheel", (options) =>
    withSeed(AutoMovieArchetypeServiceWheel.part({ ...AutoMovieArchetypeServiceWheel.REFERENCE }), options));
  add("ServiceJack", (options) =>
    withSeed(AutoMovieArchetypeServiceJack.part({
      ...AutoMovieArchetypeServiceJack.REFERENCE,
      jackLift: 0.09,
      jackRise: 0.03,
    }), options),
    { turn: [540] }, { turn: [1080] });
  return paired;
}
