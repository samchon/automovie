/**
 * Most bisections a joint's contact search may take.
 *
 * The search stops sooner at the joint's resolution
 * (`AutoMovieGeometryRomTolerance`, a hundredth of a degree), and the kept
 * positive side is clear of the contact by at most that.
 */
export const CURL_HALVINGS: number = 30;
