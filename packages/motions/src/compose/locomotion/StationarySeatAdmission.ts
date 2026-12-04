import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

const SEATING: unique symbol = Symbol("stationary seated arm admission");

/* A low seat's grounded descent, with its base and goals fully resolved. */
export namespace StationarySeatAdmission {
  export interface IInputs {
    clock: {
      descent: number;
      contact: number;
      duration: number;
      stretches: boolean;
      tempo: number | undefined;
    };
    lowering: {
      start: IAutoMovieVector3;
      goal: IAutoMovieVector3;
      feet: Record<AutoMovieHumanSide, IAutoMovieVector3>;
      crossing: IAutoMovieVector3;
      crossed: boolean;
      yaw: number;
      turn: number;
      peak: number;
      final: { pitch: number; joints: IAutoMovieMotionHumanPosture["joints"] };
    };
    supports: readonly Extract<
      IAutoMovieMotionHumanContactWindow.ISupport,
      { kind: "ground" }
    >[];
    armrests: {
      yaw: number;
      left: IAutoMovieVector3 | undefined;
      right: IAutoMovieVector3 | undefined;
    };
    pose: IAutoMoviePose;
    palm: Omit<IAutoMovieMotionHumanPosture, "root" | "limbs">;
  }

  export interface IPath {
    hanging: boolean;
    arms: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmTrajectory.Played>
    >;
  }

  export interface IHandover {
    [SEATING]: IExchange | undefined;
  }

  export type Results = readonly (IAdmission | undefined)[];

  /* The preceding preparation can lend its admissions to this occurrence. */
  export function handover(previous: Results | undefined): IHandover {
    return {
      [SEATING]:
        previous === undefined ? undefined : { previous, last: [], ordinal: 0 },
    };
  }

  export function results(handover: IHandover): Results | undefined {
    return handover[SEATING]?.last;
  }

  /* Final placement owns its bound paths, so it needs no trial receipts. */
  export function release(handover: IHandover): void {
    const exchange: IExchange | undefined = handover[SEATING];
    if (exchange === undefined) return;
    exchange.previous = undefined;
    exchange.last.length = 0;
  }

  /* A command gets one slot, including when it cannot share a preparation. */
  export function take(
    handover: IAutoMovieMotionHumanActionContext.IHandover | undefined,
  ):
    | ((body: IAutoMovieMotionHumanBody, inputs: IInputs) => IStage | undefined)
    | undefined {
    if (handover === undefined || !(SEATING in handover)) return undefined;
    const own: IHandover = handover as IHandover &
      IAutoMovieMotionHumanActionContext.IHandover;
    const exchange: IExchange = (own[SEATING] ??= {
      previous: undefined,
      last: [],
      ordinal: 0,
    });
    const ordinal: number = exchange.ordinal++;
    return (body: IAutoMovieMotionHumanBody, inputs: IInputs): IStage | undefined => {
      // The group's planned routes have no warm dependency or writes to replay.
      if (handover.warm.length !== 0 || handover.last.length !== 0)
        return undefined;
      const data: Data | typeof UNSUPPORTED = capture(inputs, new Set());
      if (data === UNSUPPORTED) return undefined;
      const previous: IAdmission | undefined = exchange.previous?.[ordinal];
      // A prepared body's rig data are fixed for its lifetime.
      const earlier: IPath | undefined =
        previous?.body === body && same(previous.data, data)
          ? previous.path
          : undefined;
      return {
        earlier,
        remember(path: IPath): void {
          if (handover.last.length === 0)
            exchange.last[ordinal] = { body, data, path };
        },
      };
    };
  }

  interface IStage {
    earlier: IPath | undefined;
    remember(path: IPath): void;
  }

  interface IExchange {
    previous: Results | undefined;
    last: (IAdmission | undefined)[];
    ordinal: number;
  }

  interface IAdmission {
    body: IAutoMovieMotionHumanBody;
    data: Data;
    path: IPath;
  }
}

type Data = string | number | boolean | null | undefined | IRecord;

interface IRecord {
  prototype: object | null;
  fields: readonly IField[];
}

interface IField {
  name: string;
  enumerable: boolean;
  value: Data;
}

const UNSUPPORTED: unique symbol = Symbol();

/* Only detached, ordered values serve as an input receipt. */
function capture(
  value: unknown,
  active: Set<object>,
): Data | typeof UNSUPPORTED {
  if (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  )
    return value;
  if (typeof value !== "object" || active.has(value)) return UNSUPPORTED;
  const prototype: object | null = Object.getPrototypeOf(value);
  if (
    prototype !== Object.prototype &&
    prototype !== Array.prototype &&
    prototype !== null
  )
    return UNSUPPORTED;
  active.add(value);
  const fields: IField[] = [];
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") return UNSUPPORTED;
    const field: PropertyDescriptor = Object.getOwnPropertyDescriptor(
      value,
      key,
    )!;
    if (!("value" in field)) return UNSUPPORTED;
    const copied: Data | typeof UNSUPPORTED = capture(field.value, active);
    if (copied === UNSUPPORTED) return UNSUPPORTED;
    fields.push({ name: key, enumerable: field.enumerable === true, value: copied });
  }
  active.delete(value);
  return { prototype, fields };
}

function same(first: Data, second: Data): boolean {
  if (Object.is(first, second)) return true;
  return (
    first !== null &&
    typeof first === "object" &&
    second !== null &&
    typeof second === "object" &&
    first.prototype === second.prototype &&
    first.fields.length === second.fields.length &&
    first.fields.every((field: IField, index: number): boolean => {
      const other: IField = second.fields[index]!;
      return (
        field.name === other.name &&
        field.enumerable === other.enumerable &&
        same(field.value, other.value)
      );
    })
  );
}
