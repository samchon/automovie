import { readProductionSdkIdentity } from "./readProductionSdkIdentity";

/** Share one SDK scan within a single immutable capture or render invocation. */
export function createCaptureSdkReader(root: string): () => Promise<string> {
  let sdk: Promise<string> | undefined;
  return (): Promise<string> => {
    sdk ??= readProductionSdkIdentity(root, "process");
    return sdk;
  };
}
