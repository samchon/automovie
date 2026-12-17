import { readErrorCode } from "../file/readErrorCode";

/** Load the optional writer only for export. Preserve nested module failures. */
export async function loadExportWriter(): Promise<typeof import("@automovie/exchange")> {
  try {
    return await import("@automovie/exchange");
  } catch (cause) {
    const code: unknown = readErrorCode(cause);
    if ((code === "MODULE_NOT_FOUND" ||
      code === "ERR_MODULE_NOT_FOUND") && cause instanceof Error
      && /^Cannot find (?:package|module) ['"]@automovie\/exchange['"]/u.test(cause.message))
      throw new Error("Install @automovie/exchange in the production alongside @automovie/host to export.", { cause });
    throw cause;
  }
}
