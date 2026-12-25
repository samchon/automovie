import type { IMotionArchive } from "./IMotionArchive";

/** Write the module that a page gets in place of a prepared one. It exports the prepared value. */
export function writeMotionPageModule(
  { key, identity }: Pick<IMotionArchive, "key" | "identity">,
): string {
  const download: string = `const response = await fetch("/__automovie/motion/${key}");
if (!response.ok) throw new Error("Motion archive failed: " + response.status);
const bytes = new Uint8Array(await response.arrayBuffer());`;
  return identity === null ?
    `import { AutoMovieCompiler } from "@automovie/compiler";
${download}
export default AutoMovieCompiler.decode(bytes);` :
    `import { AutoMovieCompilerMotionLoading } from "@automovie/compiler";
${download}
const loaded = AutoMovieCompilerMotionLoading.load({ bytes, identity: ${JSON.stringify(identity)} });
if (!loaded.success)
  throw new Error("Motion archive cannot be used: " + loaded.errors.map((error) => error.reason).join(" "));
export default loaded.value;`;
}
