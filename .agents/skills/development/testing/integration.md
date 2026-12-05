# Integration checks

An integration check needs one of these, which no package unit suite can supply:

- a real host, such as a browser, an encoder, a child process or a file tree;
- an installed SDK;
- two packages with no dependency between them.

Test everything else in the owning package's [unit suite](unit.md). Keep one integration check per wiring or host contract, and test the logic behind it in units.

## Placement

Put a check that uses one package with its host in `packages/<name>/test/integration/`. Put a check across packages in `test/src/integration/<workflow>/`. Name each case file after the `test_<owner>_<behavior>` function it exports.

Keep host-specific fixtures beside their checks. Run integration checks separately from unit suites.
