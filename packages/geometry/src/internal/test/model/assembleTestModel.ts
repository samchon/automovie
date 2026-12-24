import type { IModelInput } from "../../model-runtime/IModelInput";
import type { IModelRecord } from "../../model-runtime/IModelRecord";
import { ModelIssues } from "../../model-runtime/ModelIssues";
import { assembleModel } from "../../model-runtime/assembleModel";
import { modelForms } from "../../model-form/modelForms";
import { digestTestContent } from "./digestTestContent";

/** Assemble a model of which nothing may differ from its declaration. What does is thrown. */
export function assembleTestModel(input: IModelInput): IModelRecord {
  const issues: ModelIssues = new ModelIssues();
  const record: IModelRecord = assembleModel(input, (shape, physical, index) =>
    issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), digestTestContent, issues);
  if (issues.errors.length) throw Object.assign(issues, {
    toString: (): string => issues.errors.map(({ reason }) => reason).join(" / "),
  });
  return record;
}
