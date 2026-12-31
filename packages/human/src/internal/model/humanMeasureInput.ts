import type {
  AutoMovieHumanJointName,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerQueryContext,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanInput,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_PARAMETER_FIELDS } from "../parameter-resolution/HUMAN_PARAMETER_FIELDS";
import { HUMAN_MEASURES } from "./HUMAN_MEASURES";
import type { HumanMeasureOf } from "./HumanMeasureOf";
import type { IHumanMeasure } from "./IHumanMeasure";
import { admitHumanMeasure } from "./admitHumanMeasure";
import { humanMeasurePlaces } from "./humanMeasurePlaces";

/** Read from a declared person what one measure needs, and nothing else. */
export function humanMeasureInput(
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>,
  name: keyof IAutoMovieBodyMeasure,
): IMeasureInput {
  const row: IHumanMeasure = HUMAN_MEASURES[name];
  switch (row.type) {
    case "joint": {
      const places: ReturnType<typeof humanMeasurePlaces> = humanMeasurePlaces(
        row,
      );
      const stations: IStation[] = [];
      const observations = member.child("observations");
      for (let i: number = 0; observations; ++i) {
        const item = observations.child(i);
        if (!item) break;
        const joint: Joint = item.child("joint")!.value;
        const place = places.find((one) => one.joint === joint);
        if (!place || item.child("posture")!.value !== "T") continue;
        stations.push({
          joint,
          frame: item.child("frame")!.value,
          source: item.child("source")!.value,
          point: item.child(place.tip ? "toward" : "center")?.value,
        });
      }
      return { type: "joint", name: name as HumanMeasureOf<"joint">, stations };
    }
    case "mass": {
      const prior = member.field("prior")?.value;
      const massKg = member.field("massKg")?.value;
      return {
        type: "mass",
        prior,
        massKg,
        stature: prior?.type === "bmi" && massKg === undefined
          ? member.child("parameters")?.child("body")?.child("anatomy")?.child("stature")?.value
          : undefined,
      };
    }
    case "head":
      return {
        type: "head",
        name: name as HumanMeasureOf<"head">,
        value: member.child("parameters")!.child("head")?.child(row.field)?.value,
      };
    case "pair": {
      const extremities = member.child("parameters")!.child("extremities");
      const read = (side: "left" | "right"): number | undefined => row.part === "hands"
        ? extremities?.child("hands")?.child(side)?.child(row.field)?.value
        : extremities?.child("feet")?.child(side)?.child(row.field)?.value;
      return {
        type: "pair",
        name: name as HumanMeasureOf<"pair">,
        left: read("left"),
        right: read("right"),
      };
    }
    case "tape": {
      const body = member.child("parameters")!.child("body")!.child("anatomy")!;
      const value: number | undefined = body.child(row.field)?.value;
      const tape: HumanMeasureOf<"tape"> = name as HumanMeasureOf<"tape">;
      // Project only the dependencies of the admitted value. Keep the
      // original statement for the query to attribute its warning.
      const direct = admitHumanMeasure(value, HUMAN_PARAMETER_FIELDS.body.fields.anatomy.fields[row.field]);
      if (direct !== undefined && direct === value) return { type: "measured", name: tape, value };
      const prior = direct === undefined ? member.field("prior")?.value : undefined;
      // An estimate rests on every stated dimension, a stated one on itself.
      return prior === undefined
        ? { type: "tape", name: tape, anatomy: { [row.field]: value } }
        : {
            type: "tape",
            name: tape,
            prior,
            massKg: member.field("massKg")?.value,
            anatomy: body.value,
          };
    }
  }
}
type Joint = AutoMovieHumanJointName;

interface IStation {
  readonly joint: Joint;
  readonly frame: IAutoMovieHumanInput.IObservation["frame"];
  readonly source: string;
  readonly point: IAutoMovieVector3 | undefined;
}

interface IJointInput {
  readonly type: "joint";
  readonly name: HumanMeasureOf<"joint">;
  readonly stations: readonly IStation[];
}

/** A direct tape already admitted during projection, without a warning. */
interface IMeasuredInput {
  readonly type: "measured";
  readonly name: HumanMeasureOf<"tape">;
  readonly value: number;
}

interface ITapeInput {
  readonly type: "tape";
  readonly name: HumanMeasureOf<"tape">;
  readonly anatomy: IAutoMovieHumanBodyAnatomy;
  readonly prior?: IAutoMovieHumanSurveyPrior;
  readonly massKg?: number;
}

interface IMassInput {
  readonly type: "mass";
  readonly massKg: number | undefined;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
  readonly stature: number | undefined;
}

interface IHeadInput {
  readonly type: "head";
  readonly name: HumanMeasureOf<"head">;
  readonly value: number | undefined;
}

interface IPairInput {
  readonly type: "pair";
  readonly name: HumanMeasureOf<"pair">;
  readonly left: number | undefined;
  readonly right: number | undefined;
}

type IMeasureInput = IJointInput | IMeasuredInput | ITapeInput | IMassInput | IHeadInput | IPairInput;
