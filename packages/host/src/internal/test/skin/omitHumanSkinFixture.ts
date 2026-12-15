/**
 * A module without a preparation entry export.
 *
 * Bundling it as a preparation entry fails esbuild's export resolution,
 * exercising the host's capability-gap response.
 */
export const nothingPrepared: number = 1;
