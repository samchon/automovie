/** One package's public symbols and private declarations at the inspected revision. */
export interface ISdkInventory {
  errors: string[];
  privateDeclarations: string[];
  internalAliases: string[];
  publicFiles: number;
  rootExports: number;
}
