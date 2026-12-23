/** How to install the host that runs every production command. */
export const PRODUCTION_HOST_SETUP: string = [
  "Production commands come from @automovie/host in the production's folder.",
  "Use the SDK version printed by pnpm exec automovie --version.",
  "With the automovie catalog, add @automovie/host at that version in pnpm-workspace.yaml.",
  'Add "@automovie/host": "catalog:automovie" to the production\'s devDependencies and run pnpm install at the workspace root.',
  "Without a catalog, run pnpm add -D @automovie/host@<version> in the production folder.",
].join("\n");
