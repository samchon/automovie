import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentPath,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartSpace,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "vitest";

import * as environments from "../../../index";

const LIST_MARKDOWN: string = Buffer.from("IyAjODg2MCB1bnNlZW4gc2NlbmVzIGxpc3QKCkF1dGhvcmVkIGFuZCBoZWxkIGJ5IHdvcmtlciBgY2FtcGFpZ24tMTVgIChzZWN0aW9uIDE1KSwgd2hpY2ggd3JvdGUgbm8KZW52aXJvbm1lbnQgdGVtcGxhdGUgYW5kIG5vIGZhbWlseS4gVGhlIGxpc3QgaXMgZnJvemVuIGJlZm9yZSBldmFsdWF0aW9uIGFuZAprZXB0IGFzIHdyaXR0ZW47IG5vIHNjZW5lIGlzIHJlcGxhY2VkIGJ5IGFuIGVhc2llciBvbmUuCgpGcmVlemUgY29tbWl0IGZvciB0aGUgZmFtaWxpZXM6IGAzZDllNWFiNDkxNjViZGM4ZDY2YzU3OTcxZTM2NDUzMGFiYjE5MzQ3YC4KTGFzdCBjb21taXQgb2YgIzc3ODQgZm9yIHRoZSBwb3N0LWZyZWV6ZSBjb21wYXJpc29uOiBgMzM4YTI1MWFkNGJhMDhiZjE2NTgxNjgzZWVjYTY2NjE2ZWUzYTMzYmAuClRoZSBkaWdlc3Qgb2YgdGhlIExGLW5vcm1hbGl6ZWQgYnl0ZXMgb2YgdGhpcyBmaWxlIGlzIHJlY29yZGVkIGluCltrbm93bGVkZ2UtMDQtODg2MC11bnNlZW4tc2NlbmVzLm1kXShrbm93bGVkZ2UtMDQtODg2MC11bnNlZW4tc2NlbmVzLm1kKSwKW3BsYW4ubWRdKHBsYW4ubWQpIGFuZCBbaGFuZG9mZnMubWRdKGhhbmRvZmZzLm1kKSBiZWZvcmUgdGhlIGZyZWV6ZTsgaXQgaXMKY29tcGFyZWQgYWZ0ZXIgZXZhbHVhdGlvbi4KCiMjIFNjZW5lcwoKRXZlcnkgc2NlbmUgaXMgd3JpdHRlbiBmcm9tIHB1YmxpYyBpbXBvcnRzIChgQGF1dG9tb3ZpZS9lbnZpcm9ubWVudHNgLApgQGF1dG9tb3ZpZS9pbnRlcmZhY2VgIGFuZCwgd2hlcmUgYSBzdGF0ZSBvciBjb250cm9sIGNoZWNrIG5lZWRzIGl0LCB0aGUKcHVibGljIGBAYXV0b21vdmllL2NvbXBpbGVyYCkuIFN1cHBsaWVkIG1hcmtlciBwYXJ0cyBhbmQgc3VwcGxpZWQgZG9vci9sb2FkCnBhcnRzIGFyZSBsb2NhbCBwdWJsaWMtaW50ZXJmYWNlIGxpdGVyYWxzLCBub3QgcHJpdmF0ZSBoZWxwZXJzIG9yIHRlbXBsYXRlcy4KTm8gc2NlbmUgbmFtZXMgYSBzY2VuZSB0aGF0IGFuIGlzc3VlIG9mIHRoaXMgY2FtcGFpZ24gbmFtZXMsIGFuZCBubyBzY2VuZSBuZWVkcwphIGdhcm1lbnQuCgp8ICMgfCBVbnNlZW4gc2NlbmUgfCBGYW1pbGllcyBhbmQgY29uZGl0aW9ucyB8IERlY2xhcmF0aW9uIHRvIGF0dGVtcHQgZnJvbSBwdWJsaWMgaW1wb3J0cyB8IFJlcXVpcmVkIHJlc3VsdCB0byBqdWRnZSB8CnwgLS0tIHwgLS0tIHwgLS0tIHwgLS0tIHwgLS0tIHwKfCAxIHwgZGVudGFsIG9wZXJhdG9yeSB8IEZvY3VzLCBjaGFuZ2luZyB8IGBBdXRvTW92aWVFbnZpcm9ubWVudFN0YXRpb25zLmFyb3VuZGA6IGBob3N0YCBsYXlvdXQgd2l0aCBheGlzIGBjaGFpcjogWyJ1cHJpZ2h0IiwicmVjbGluZWQiXWAgYW5kIG9uZSBjb25kaXRpb25hbCBlbnRyeTsgcm9vbSBgeyB3aWR0aDogNSwgZGVwdGg6IDUgfWA7IGZvY3VzIGNoYWlyIGZpeHR1cmUgd2l0aCBgcmVsYXRpb246IHsgdHlwZTogImF0IiwgYXQ6IHsgeDogMCwgejogMCB9IH1gOyBzdGF0aW9ucyBrZXlzIGBbImRlbnRpc3QiLCJhc3Npc3RhbnQiLCJsYW1wIl1gLCBgZ2FwOiAwLjRgOyBzaXRlcyBgeyB1c2U6IHsgeDogMCwgeTogMC4zLCB6OiAwIH0gfWAgfCBUaHJlZSBzdGF0aW9ucyBzdGFuZCBhcm91bmQgdGhlIGNoYWlyIGF0IHRoZSBkZWNsYXJlZCBnYXAgZmFjaW5nIGl0OyB0aGUgaG9zdCBlbnRyeSBleGlzdHMgb25seSBpbiBgcmVjbGluZWRgOyBvbmUgbGF5b3V0IGlzIHByZXBhcmVkIGZvciBlYWNoIGRpc3RpbmN0IGF4aXMgc3RhdGUgYW5kIG5vbmUgb24gYSByZXBlYXRlZCByZWFkOyBubyByZXBlYXRlZCBjb29yZGluYXRlcy4gfAp8IDIgfCBvcmNoYXJkIHRyZWxsaXMgfCBTcGluZSwgY2hhbmdpbmcgY2VsbCB8IGBBdXRvTW92aWVFbnZpcm9ubWVudFNwaW5lLmNvbXBvc2VgIHdpdGggYGNlbGxzOiB7IG5hbWU6ICJyb3ciLCBrZXlzOiBbImFwcGxlIiwicGVhciIsInBsdW0iXSwgc3BhY2U6IG1hcmtlciB9YCwgYHNwYWNpbmc6IDIuNWAsIHN0cmFpZ2h0IGNvdXJzZSBvZiA1IG0sIGBieUtleTogeyBwZWFyOiB7IHNwYWNlOiBjaGFuZ2VkIH0gfWAgd2hlcmUgYGNoYW5nZWRgIGhhcyBheGlzIGBzZWFzb246IFsiYmFyZSIsImZydWl0Il1gIGFuZCBhIGNvbmRpdGlvbmFsIG1hcmtlciB8IFRoZSB0aHJlZSBjZWxscyBmb2xsb3cgdGhlIGNvdXJzZSBpbiBhdXRob3JlZCBrZXkgb3JkZXIgYXQgMi41IG0gc3BhY2luZzsgb25seSB0aGUgYHBlYXJgIGNlbGwgZ2FpbnMgaXRzIG1hcmtlciBpbiBgZnJ1aXRgOyBvbmUgbGF5b3V0IHBlciBkaXN0aW5jdCBzdGF0ZTsgc2libGluZ3Mga2VlcCBwYXRocyBhbmQgZHJhd3MuIHwKfCAzIHwgc2Nob29sIHF1YWRyYW5nbGUgfCBDb3VydCwgdHVybmVkIHwgYEF1dG9Nb3ZpZUVudmlyb25tZW50Q291cnQuY29tcG9zZWAgd2l0aCBgcmFkaXVzOiA1YCwgY2VsbHMga2V5cyBgWyJub3J0aCIsImVhc3QiLCJzb3V0aCIsIndlc3QiXWAgaG9sZGluZyBtYXJrZXJzLCBtaWRkbGUgZnJhbWVkIG1hcmtlciBhdCBgeyB4OiAwLCB6OiAwIH1gOyB3cmFwIHRoZSBjb3VydCBpbiBhIGNoaWxkIHNwYWNlIHdpdGggYSBxdWFydGVyLXR1cm4gYGZyYW1lYCBhYm91dCBYIChgeHl6dzogW01hdGguU1FSVDFfMiwgMCwgMCwgTWF0aC5TUVJUMV8yXWApIHwgVGhlIHJpbmcga2VlcHMgcmFkaXVzIDUgYW5kIGF1dGhvcmVkIGNlbGwgb3JkZXIgaW4gdGhlIHR1cm5lZCBmcmFtZTsgZXZlcnkgY2VsbCwgbWlkZGxlLCBhbmNob3IgYW5kIHJvdXRlIGlzIHRyYW5zZm9ybWVkIGJ5IHRoZSBzYW1lIGZyYW1lOyBubyByZXBlYXRlZCBjb29yZGluYXRlcy4gfAp8IDQgfCBjaW5lbWEgYmFsY29ueSB8IFRpZXJzIHwgYEF1dG9Nb3ZpZUVudmlyb25tZW50VGllcnMuY29tcG9zZWAgd2l0aCBgY2VsbHM6IHsgbmFtZTogInJvdyIsIGtleXM6IFsiZnJvbnQiLCJtaWRkbGUiLCJiYWNrIl0sIHNwYWNlOiBtYXJrZXIgfWAsIGByaXNlOiAwLjM1YCwgYHJ1bjogMS4yYCwgYSBmcmFtZWQgc3RhZ2UgbWFya2VyIG5hbWVkIGBzdGFnZWAgYXQgYHsgeDogMCwgejogMCB9YCwgYW5kIG9uZSBzaWdodCBwZXIgcm93IGBmcm9tOiBbInJvdyIsIGtleSwgIm1hcmtlciJdYCBgdG86IFsic3RhZ2UiXWAsIGBib3VuZDogImF0LWxlYXN0ImAsIGBzaGFyZTogMWAgfCBSb3dzIHN0YW5kIGF0IGB5ID0gaW5kZXggKiAwLjM1YCBhbmQgYHogPSBpbmRleCAqIDEuMmAgYmVoaW5kIHRoZSBzdGFnZTsgYWxsIHRocmVlIHNpZ2h0cyBhcmUgcmVwb3J0ZWQgYnkgYGVudmlyb25tZW50LnNpZ2h0c2A7IG5vIHJlcGVhdGVkIGNvb3JkaW5hdGVzLiB8CnwgNSB8IHBhcmtpbmcgZ2FyYWdlIHwgU3RhY2sgfCBgQXV0b01vdmllRW52aXJvbm1lbnRTdGFjay5jb21wb3NlYCB3aXRoIGxldmVscyBrZXlzIGBbImdyb3VuZCIsImRlY2siLCJyb29mIl1gLCBgaGVpZ2h0OiAzYCwgbWFya2VycyBvbiBlYWNoIGxldmVsLCBhbmQgbGlua3MgYGdyb3VuZCAtPiBkZWNrYCBhbmQgYGRlY2sgLT4gcm9vZmAgYmV0d2VlbiBtYXJrZXIgcG9ydHMgfCBMZXZlbHMgc3RhbmQgYXQgYHkgPSAwLCAzLCA2YDsgZWFjaCBsaW5rIGpvaW5zIHRoZSBuYW1lZCBwb3J0cyBvZiBhZGphY2VudCBsZXZlbHM7IHN1cHBvcnQgYW5kIHJvdXRlIHJlYWRlcnMgYWdyZWU7IG5vIHJlcGVhdGVkIGNvb3JkaW5hdGVzLiB8CnwgNiB8IGhvc3BpdGFsIGNvcnJpZG9yIHwgTmV0d29yayB8IGBBdXRvTW92aWVFbnZpcm9ubWVudE5ldHdvcmsuY29tcG9zZWAgd2l0aCBub2RlcyBgd2VzdGAgYXQgYCgtMywwLDApYCwgYGVhc3RgIGF0IGAoMywwLDApYCwgYG5vcnRoYCBhdCBgKDAsMCw0KWAgaG9sZGluZyBtYXJrZXJzLCBhbmQgbGlua3MgYHdlc3QgLT4gZWFzdGAsIGB3ZXN0IC0+IG5vcnRoYCwgYG5vcnRoIC0+IGVhc3RgIG9uIG5hbWVkIHBvcnRzIHwgRWFjaCBsaW5rIGxlbmd0aCBlcXVhbHMgdGhlIGRpc3RhbmNlIGJldHdlZW4gaXRzIG5vZGUgcG9ydHMgKDYsIDUsIDUpOyB0aGUgcm91dGUgZ3JhcGggcmVwb3J0cyB0aHJlZSBsaW5rczsgbm9kZXMga2VlcCBhdXRob3JlZCBvcmRlciBhbmQgaWRlbnRpdGllcy4gfAp8IDcgfCBiYW5rIHZhdWx0IHwgR2F0ZSB8IGBBdXRvTW92aWVFbnZpcm9ubWVudEdhdGUuY29tcG9zZWAgd2l0aCBgbWF4QWN0aXZlOiAxYCwgdHdvIHRocmVzaG9sZCBwbGFjZW1lbnRzIGBvdXRlcmAgYXQgYHg6IDBgIGFuZCBgaW5uZXJgIGF0IGB4OiAyYCwgZWFjaCB1c2luZyBhIHN1cHBsaWVkIGxvY2FsIGRvb3IgcGFydCB3aXRoIGNvbnRyb2wgYHN3aW5nYCwgYGFjdGl2ZTogWzEwLCA5MF1gOyBpZiBuZWVkZWQgYSBzdGFnaW5nIG1vdmVzIGJvdGggdGhyZXNob2xkcyB0aHJvdWdoIGBzd2luZ2AgfCBQbGFjZW1lbnRzIHN0YW5kIGF0IHRoZSBkZWNsYXJlZCBmcmFtZXMgYW5kIGNhcnJ5IHRoZSBjb250cm9sIGxpbWl0czsgYSBzY2VuZSBpbiB3aGljaCBib3RoIHRocmVzaG9sZHMgYXJlIGFjdGl2ZSByZXBvcnRzIHRoZSBnYXRlIGxpbWl0IGZpbmRpbmcgYW5kIHJldGFpbnMgdGhlIGRyYXdhYmxlIHJlc3Q7IGZyZXNoIGFuZCByZXRhaW5lZCByZXN1bHRzIGFncmVlLiB8CnwgOCB8IGxhdW5kcnkgY29udmV5b3IgfCBXb3JrIGxpbmUgfCBgQXV0b01vdmllRW52aXJvbm1lbnRXb3JrTGluZS5jb21wb3NlYCB3aXRoIHN0YXRpb25zIGBzdGFydGAgYXQgYCgwLDAsMClgLCBgZm9sZGAgYXQgYCgzLDAsMClgLCBgcGFja2AgYXQgYCg2LDAsMClgIHdob3NlIGNlbGxzIGhvbGQgYSBwYWQgd2l0aCBhIGB3YWl0YCBwb3J0LCBhbmQgYSBsb2FkIHNwYWNlIHdpdGggYSBjcmF0ZSB3aG9zZSBiYXNlIHBvcnQgYmluZHMgYGJ5YCB8IFRoZSBsb2FkIHN0YW5kcyBvbiB0aGUgZmlyc3Qgc3RhdGlvbidzIHdhaXRpbmcgcG9ydDsgY29uc2VjdXRpdmUgc3RhdGlvbnMgYXJlIGxpbmtlZCBpbiBvcmRlcjsgdGhlIHJvdXRlIGdyYXBoIGNvbnRhaW5zIHRoZSBoYW5kb3ZlciBsaW5rczsgc3VwcGxpZWQgcGFydCBwb3J0cyBrZWVwIHRoZWlyIGlkZW50aXRpZXMuIHwKfCA5IHwgYWxsb3RtZW50IGdhcmRlbiB8IEdyb3VuZCwgd2F0ZXIgfCBgQXV0b01vdmllRW52aXJvbm1lbnRHcm91bmQuY29tcG9zZWAgd2l0aCBgc2VlZDogN2AsIHRlcnJhaW4gYHsgd2lkdGg6IDEyLCBkZXB0aDogMTIsIHJlbGllZjogeyB0eXBlOiAicGxhbmUiIH0sIHRvbGVyYW5jZTogMC4wMiwgZmluaXNoLCB3YXRlcjogW3sgaWQ6ICJwb25kIiwgaGVpZ2h0OiAwLCBkZXB0aDogMSwgZmluaXNoLCBncmFkZTogeyBjdXQ6IDEsIGZpbGw6IDEgfSwgb3V0bGluZTogcmVjdGFuZ2xlIH1dIH1gLCBvbmUgcGF0aCBmcm9tIGAoMCwwKWAgdG8gYCg0LDApYCBvZiB3aWR0aCAxLCBhbmQgb25lIGxhbmRtYXJrIGF0IGAoMiwgMylgIHdpdGggYW4gaW5saW5lIG9iamVjdCBtYXJrZXIgfCBUaGUgZ3JvdW5kIHNwYWNlIGlzIGxhaWQsIHRoZSBwYXRoIGFuZCBsYW5kbWFyayBhbmNob3JzIG1hdGNoIHRoZWlyIGRlY2xhcmVkIHBvaW50cywgdGhlIHBvbmQgd2F0ZXIgc3VyZmFjZSBpcyBhdCBsZXZlbCAwIHdpdGggZGVwdGggMSwgYW5kIHRoZSB3YXRlciBpcyBjYXJyaWVkIGJ5IGdyb3VuZCwgcm91dGUgYW5kIHBpY3R1cmUgcmVhZGVyczsgbm8gcmVwZWF0ZWQgY29vcmRpbmF0ZXMuIHwKfCAxMCB8IG11c2V1bSByb3R1bmRhIHwgQ291cnQgKyBGb2N1cyB8IGBBdXRvTW92aWVFbnZpcm9ubWVudENvdXJ0LmNvbXBvc2VgIHdpdGggYHJhZGl1czogNmAsIGNlbGxzIGtleXMgYFsiZ2FsbGVyeUEiLCJnYWxsZXJ5QiIsImdhbGxlcnlDIl1gIGhvbGRpbmcgbWFya2VycywgYW5kIG1pZGRsZSBzcGFjZSA9IGBBdXRvTW92aWVFbnZpcm9ubWVudFN0YXRpb25zLmFyb3VuZGAgd2l0aCBhIHNjdWxwdHVyZSBmb2N1cyBhdCB0aGUgbWlkZGxlIGFuZCBzdGF0aW9ucyBrZXlzIGBbInZpZXdlciIsImd1aWRlIiwiY2FtZXJhIl1gLCBgZ2FwOiAwLjVgIHwgVGhlIHRocmVlIHN0YXRpb25zIHN1cnJvdW5kIHRoZSBzY3VscHR1cmUgYXQgdGhlIGRlY2xhcmVkIGdhcCBpbnNpZGUgdGhlIGNvdXJ0IG1pZGRsZTsgdGhlIHRocmVlIGdhbGxlcnkgY2VsbHMgc3RhbmQgb24gdGhlIHJhZGl1cy02IHJpbmc7IGJvdGggZmFtaWxpZXMga2VlcCB0aGVpciBvd24gcGF0aHMgYW5kIG5vIGNvb3JkaW5hdGVzIHJlcGVhdCBhIHJlbGF0aW9uLiB8CnwgMTEgfCB3YXJlaG91c2UgbWV6emFuaW5lIHwgU3RhY2sgKyBOZXR3b3JrIHwgYEF1dG9Nb3ZpZUVudmlyb25tZW50U3RhY2suY29tcG9zZWAgd2l0aCBsZXZlbHMga2V5cyBgWyJsb3dlciIsInVwcGVyIl1gLCBgaGVpZ2h0OiA0YDsgYGxvd2VyYCBob2xkcyBhIG1hcmtlciwgYHVwcGVyYCBzcGFjZSA9IGBBdXRvTW92aWVFbnZpcm9ubWVudE5ldHdvcmsuY29tcG9zZWAgd2l0aCBub2RlcyBgd2VzdGAgYW5kIGBlYXN0YCBhdCBgKC0zLDAsMClgIGFuZCBgKDMsMCwwKWAgYW5kIG9uZSBsaW5rIG9uIG5hbWVkIHBvcnRzIHwgTGV2ZWxzIHN0YW5kIGF0IGB5ID0gMGAgYW5kIGB5ID0gNGA7IHRoZSBuZXR3b3JrIGxpbmsgYXQgdGhlIHVwcGVyIGxldmVsIGhhcyBsZW5ndGggNiBhbmQga2VlcHMgdGhlIHVwcGVyIGxldmVsJ3MgZnJhbWU7IHJvdXRlIGFuZCBzdXBwb3J0IHJlYWRlcnMgYWdyZWUuIHwKfCAxMiB8IGJvdHRsaW5nIGNvbnZleW9yIHwgV29yayBsaW5lICsgU3BpbmUgfCBgQXV0b01vdmllRW52aXJvbm1lbnRXb3JrTGluZS5jb21wb3NlYCB3aXRoIHN0YXRpb25zIGBmaWxsYCBhdCBgKDAsMCwwKWAgYW5kIGBjYXBgIGF0IGAoNCwwLDApYDsgc3RhdGlvbiBgZmlsbGAgc3BhY2UgPSBgQXV0b01vdmllRW52aXJvbm1lbnRTcGluZS5jb21wb3NlYCB3aXRoIGNlbGxzIGtleXMgYFsiZnJvbnQiLCJyZWFyIl1gLCBgc3BhY2luZzogMmAgYW5kIG1hcmtlcnM7IGEgbG9hZCBjcmF0ZSBib3VuZCB0byB0aGUgZmlyc3Qgd2FpdGluZyBwb3J0IHwgVGhlIGxvYWQgc3RhbmRzIG9uIHRoZSBmaXJzdCBzdGF0aW9uJ3Mgd2FpdGluZyBwb3J0OyB0aGUgdHdvIHNwaW5lIGNlbGxzIGluc2lkZSB0aGF0IHN0YXRpb24gc3RhbmQgMiBtIGFwYXJ0IGluIGF1dGhvcmVkIG9yZGVyOyB0aGUgaGFuZG92ZXIgbGluayBqb2lucyB0aGUgdHdvIHN0YXRpb25zOyBubyByZXBlYXRlZCBjb29yZGluYXRlcy4gfAp8IDEzIHwgYm90YW5pY2FsIGdhcmRlbiB8IENvdXJ0ICsgR3JvdW5kIHwgYEF1dG9Nb3ZpZUVudmlyb25tZW50Q291cnQuY29tcG9zZWAgd2l0aCBgcmFkaXVzOiA3YCwgY2VsbHMga2V5cyBgWyJraW9za0EiLCJraW9za0IiLCJraW9za0MiXWAgaG9sZGluZyBtYXJrZXJzLCBhbmQgbWlkZGxlIHNwYWNlID0gYEF1dG9Nb3ZpZUVudmlyb25tZW50R3JvdW5kLmNvbXBvc2VgIHdpdGggYHNlZWQ6IDExYCwgdGVycmFpbiBwbGFuZSBgeyB3aWR0aDogNiwgZGVwdGg6IDYgfWAsIG9uZSBwYXRoIGFuZCBvbmUgbGFuZG1hcmsgYXQgYCgxLCAyKWAgfCBUaGUgZ3JvdW5kIG1pZGRsZSBsYXlzIGl0cyB0ZXJyYWluLCBwYXRoIGFuZCBsYW5kbWFyayBhdCB0aGVpciBkZWNsYXJlZCBwb2ludHM7IHRoZSB0aHJlZSBraW9za3Mgc3RhbmQgb24gdGhlIHJhZGl1cy03IHJpbmc7IGFuY2hvcnMgYW5kIHJvdXRlcyBhZ3JlZSBhY3Jvc3MgYm90aCBmYW1pbGllcy4gfAp8IDE0IHwgbGlnaHRob3VzZSBnYWxsZXJ5IHwgU3RhY2sgKyBGb2N1cyB8IGBBdXRvTW92aWVFbnZpcm9ubWVudFN0YWNrLmNvbXBvc2VgIHdpdGggbGV2ZWxzIGtleXMgYFsiYmFzZSIsImdhbGxlcnkiXWAsIGBoZWlnaHQ6IDVgOyBgYmFzZWAgaG9sZHMgYSBtYXJrZXI7IGBnYWxsZXJ5YCBzcGFjZSA9IGBBdXRvTW92aWVFbnZpcm9ubWVudFN0YXRpb25zLmFyb3VuZGAgd2l0aCBmb2N1cyBsYW1wIGF0IHRoZSBtaWRkbGUsIHJvb20gYHsgd2lkdGg6IDQsIGRlcHRoOiA0IH1gLCBzdGF0aW9ucyBrZXlzIGBbImtlZXBlciIsInZpc2l0b3IiLCJtaXJyb3IiXWAsIGBnYXA6IDAuNGAgfCBUaGUgZ2FsbGVyeSBzdGF0aW9ucyBzdGFuZCBhdCBgeSA9IDVgIGFyb3VuZCB0aGUgbGFtcCBhdCB0aGUgZGVjbGFyZWQgZ2FwOyB0aGUgYmFzZSBtYXJrZXIgc3RheXMgYXQgYHkgPSAwYDsgc3RhY2sgYW5kIGZvY3VzIGtlZXAgYXV0aG9yZWQgcGF0aHMgYW5kIG5vIGNvb3JkaW5hdGVzIHJlcGVhdCBhIHJlbGF0aW9uLiB8CgojIyBFdmFsdWF0aW9uIHJ1bGVzCgotIEF0dGVtcHQgZXZlcnkgc2NlbmUgaW4gdGhpcyBvcmRlciBmcm9tIHB1YmxpYyBpbXBvcnRzLiBLZWVwIGVhY2ggc2NlbmUgYXMKICBhc2tlZC4gQSBzY2VuZSB0aGF0IGNhbm5vdCBiZSBzdGF0ZWQsIHR5cGVkLCBhZG1pdHRlZCBvciBzYXRpc2ZpZWQgaXMKICAqKlVuc3VwcG9ydGVkKiogYW5kIGtlZXBzIGl0cyBzbWFsbGVzdCBmYWlsaW5nIGV4YW1wbGUsIHRoZSBnZW5lcmFsIGxhdyBpdAogIGxhY2tzIGFuZCB0aGUgb3duZXIgb2YgdGhlIHJlcGFpciBpbiBhbiBpc3N1ZSBvZiBpdHMgb3duOyBpdCBpcyBuZXZlcgogIHJlcGxhY2VkIGJ5IGFuIGVhc2llciBzY2VuZS4KLSBKdWRnZSBlYWNoIHdyaXR0ZW4gc2NlbmUgYnkgaXRzIGRlY2xhcmF0aW9uOiBjb3VudCBjb29yZGluYXRlcyB0aGF0IHJlcGVhdCBhCiAgcmVsYXRpb24sIGZhY3RzIHN0YXRlZCB0d2ljZSwgYW5kIGVkaXRzIHRvIGFuIGVuZ2luZSwgdGVtcGxhdGUgb3IgbGF3IG1hZGUKICB0byBsZXQgdGhpcyBvbmUgc2NlbmUgcGFzcy4gQSBzYXRpc2ZpZWQgc2NlbmUgaGFzIHplcm8gb2YgZWFjaCBhbmQgbm8KICB0ZW1wbGF0ZSBlZGl0LgotIENvdW50IHdvcms6IG9uZSBsYXlvdXQgZm9yIGVhY2ggZGlzdGluY3QgY2hhbmdlLCB6ZXJvIGZvciBhIHJlcGVhdGVkIHJlYWQuCiAgUmVjb3JkIHRoZSBjb3VudCBhdCB0aGUgcmVxdWVzdGVkIE4gYW5kIDJOIG9jY3VycmVuY2VzIHdoZW4gYSBjYWxjdWxhdGlvbiBvcgogIGl0cyByZXVzZSBpcyBtZWFzdXJlZCwgd2l0aCBhIGNvbnRyb2wgdGhhdCBleGNlZWRzIHRoZSBib3VuZC4KLSBSZXBvcnQgdGhlIGZvdXIgbnVtYmVycyBvZiAjODg2MDogQXR0ZW1wdGVkLCBTYXRpc2ZpZWQsIFVuc3VwcG9ydGVkLCBOb3QgcnVuLAogIHdpdGggdGhlIG5hbWUgb2YgZXZlcnkgdW5zdXBwb3J0ZWQgc2NlbmUuIEF0dGVtcHRlZCBpcyBTYXRpc2ZpZWQgcGx1cwogIFVuc3VwcG9ydGVkLCBhbmQgd2l0aCBOb3QgcnVuIGl0IGlzIHRoZSBsZW5ndGggb2YgdGhpcyBsaXN0LgotIEZyZWV6ZSB0aGUgZmFtaWxpZXMgYXQgdGhlIGNvbW1pdCBhYm92ZSBiZWZvcmUgb3BlbmluZyB0aGlzIGxpc3QuIEFjY2VwdCBhCiAgY2hhbmdlIGFmdGVyIHRoZSBmcmVlemUgb25seSBhcyBhIGdlbmVyYWwgbGF3IG9yIHJlcGFpciB3aXRoIHR3byB1bmxpa2UgdXNlcywKICBsaXN0IGl0LCB0aGVuIGZyZWV6ZSBhZ2FpbiBhbmQgcnVuIHRoZSB3aG9sZSBsaXN0LCBzYXRpc2ZpZWQgc2NlbmVzIGluY2x1ZGVkLAogIG9uIHRoZSBuZXcgY29tbWl0IGFuZCBvbiB0aGUgbGFzdCBjb21taXQgb2YgIzc3ODQ7IGtlZXAgZWFybGllciByZXN1bHRzCiAgYmVzaWRlIGxhdGVyIG9uZXMuCi0gU2F5IHdoYXQgdGhlIHNjZW5lcyBjb3Zlci4gVGhleSBzaG93IG5vdGhpbmcgYWJvdXQgcmVsYXRpb25zIHRoYXQgbm9uZSBvZgogIHRoZW0gdXNlcywgYW5kIG5vIG51bWJlciBvZiBzY2VuZXMgc2hvd3MgdGhhdCBldmVyeSBwbGFjZSBjYW4gYmUgc3RhdGVkLgo=", "base64").toString("utf8");
// Integrity of the disclosed list only. These bytes cannot establish pre-freeze publication.
const EXPECTED_DIGEST = "sha256:363bc3cd922c3ce82998bcfb7c8f73dc826fdf9a1efcbdf3d6352d1bb4d3b530";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const AT = (x: number, y = 0, z = 0) => ({ xyz: [x, y, z], xyzw: [0, 0, 0, 1] }) as const;
const FINISH = { color: "#8a7a68", roughness: 0.5 } as const;

const markerPart: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    color: FINISH.color,
    roughness: FINISH.roughness,
    weight: { type: "measured", kg: 1 },
  },
  ports: {
    mount: { frame: AT(0, -0.1, 0), accepts: "base" },
    top: { frame: AT(0, 0.1, 0), accepts: "both" },
  },
  sites: {
    top: { frame: AT(0, 0.1, 0), surface: { type: "rectangle", width: 0.2, depth: 0.2 } },
    foot: { frame: AT(0, -0.1, 0), surface: { type: "point" } },
  },
};

function markerSpace(port = false): IAutoMoviePartSpace {
  return {
    type: "space",
    id: "unit",
    places: [{ name: "marker", frame: AT(0), use: { part: markerPart } }],
    ...(port ? { ports: { wait: { anchor: ["marker", "top"], accepts: "both" } } } : {}),
  };
}

function sightMarkerSpace(): IAutoMoviePartSpace {
  const marker = {
    type: "frame" as const,
    ports: { top: { frame: AT(0), accepts: "both" as const } },
    sites: { top: { frame: AT(0), surface: { type: "point" as const } } },
  };
  return {
    type: "space",
    id: "unit",
    places: [{ name: "marker", frame: AT(0), use: { part: marker } }],
  };
}

function markerAt(id: string, x: number, z: number): environments.AutoMovieEnvironmentGround.ILandmark {
  return {
    point: { id, at: { x, z } },
    by: ["foot"],
    content: { type: "object", model: { part: markerPart } },
  };
}

const doorPart: IAutoMoviePartAssembly = {
  type: "assembly",
  base: "sill",
  uses: {
    sill: {
      part: {
        type: "frame",
        ports: {
          mount: { frame: AT(0), accepts: "base" },
          hinge: { frame: AT(-0.45, 1), accepts: "both" },
        },
        sites: {
          way: {
            frame: { xyz: [0, 1, 0], xyzw: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] },
            surface: { type: "rectangle", width: 0.9, depth: 2 },
          },
          gate: {
            frame: AT(0),
            surface: { type: "rectangle", width: 0.9, depth: 0.04 },
            width: 0.9,
            height: 2,
          },
        },
      },
    },
    leaf: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.9, height: 2, depth: 0.04 },
          color: FINISH.color,
          roughness: FINISH.roughness,
          weight: { type: "measured", kg: 8 },
        },
        ports: { edge: { frame: AT(-0.45, 0), accepts: "both" } },
      },
    },
  },
  joins: {
    swing: {
      type: "hinge",
      from: { use: "sill", name: "hinge" },
      to: { use: "leaf", name: "edge" },
      range: [0, 120],
      home: 0,
    },
  },
  ports: { mount: { use: "sill", name: "mount" } },
  sites: { way: { use: "sill", name: "way" }, gate: { use: "sill", name: "gate" } },
  controls: { swing: { joint: "swing" } },
};

function near(actual: number, expected: number, tolerance = 1e-6): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, JSON.stringify({ actual, expected, tolerance }));
  recordCheck(`near ${actual} ≈ ${expected} (tolerance ${tolerance})`);
}

// Runtime substitutions are observable here. Establishing edits between
// revisions still requires the independent holder's source comparison.
function builders(root: object): Map<string, unknown> {
  const result = new Map<string, unknown>();
  for (const [owner, members] of Object.entries(root))
    for (const [name, value] of Object.entries(members as object))
      if (typeof value === "function") result.set(owner + "." + name, value);
  return result;
}

const originalBuilders = builders(environments);

function changedBuilders(before: ReadonlyMap<string, unknown>, after: ReadonlyMap<string, unknown>): number {
  let count = 0;
  for (const [name, value] of before) if (after.get(name) !== value) ++count;
  for (const name of after.keys()) if (!before.has(name)) ++count;
  return count;
}

function auditDeclaration(declaration: unknown): {
  readonly repeatedCoordinates: number;
  readonly repeatedFacts: number;
  readonly templateEdits: number;
} {
  let repeatedCoordinates = 0;
  let repeatedFacts = 0;
  const seen = new WeakSet<object>();
  const coordinate = (node: unknown): string | null => {
    if (node === null || typeof node !== "object") return null;
    const row = node as Record<string, unknown>;
    if (Array.isArray(row.xyz)) return row.xyz.slice(0, 3).map(Number).join(",");
    if (typeof row.x === "number" && typeof row.z === "number")
      return `${row.x},${row.y ?? 0},${row.z}`;
    if (row.position !== undefined) return coordinate(row.position);
    if (row.offset !== undefined) return coordinate(row.offset);
    if (row.frame !== undefined) return coordinate(row.frame);
    if (row.place !== undefined) return coordinate(row.place);
    if (row.at !== undefined) return coordinate(row.at);
    if (row.point !== undefined) return coordinate(row.point);
    return null;
  };
  const fact = (node: unknown): string | null => {
    if (node === null || typeof node !== "object") return null;
    const row = node as Record<string, unknown>;
    const relevant: Record<string, unknown> = {};
    for (const key of ["relation", "points", "path", "by"])
      if (row[key] !== undefined) relevant[key] = row[key];
    return Object.keys(relevant).length === 0 ? null : JSON.stringify(relevant);
  };
  const walk = (node: unknown): void => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      const coordinates = new Set<string>();
      const facts = new Set<string>();
      for (const item of node) {
        const point = coordinate(item);
        if (point !== null) {
          if (coordinates.has(point)) ++repeatedCoordinates;
          coordinates.add(point);
        }
        const statement = fact(item);
        if (statement !== null) {
          if (facts.has(statement)) ++repeatedFacts;
          facts.add(statement);
        }
        walk(item);
      }
      return;
    }
    for (const value of Object.values(node)) walk(value);
  };
  walk(declaration);
  return { repeatedCoordinates, repeatedFacts, templateEdits: changedBuilders(originalBuilders, builders(environments)) };
}

interface ISceneAudit {
  readonly repeatedCoordinates: number;
  readonly repeatedFacts: number;
  readonly templateEdits: number;
}

interface ISceneDiagnostic {
  readonly label: string;
  readonly errors: readonly unknown[];
  readonly warnings: readonly unknown[];
  readonly partial: readonly string[];
}

interface ISceneAttempt {
  readonly id: number;
  readonly status: "satisfied" | "unsupported";
  readonly errors: readonly unknown[];
  readonly warnings: readonly unknown[];
  readonly partial: readonly { readonly id: string; readonly placements: readonly string[] }[];
  readonly counts: ISceneAudit;
  readonly checks: readonly string[];
  readonly diagnostics: readonly ISceneDiagnostic[];
  readonly example?: string;
  readonly law?: string;
  readonly owner?: string;
}

interface IActiveAttempt {
  id: number;
  status: "satisfied" | "unsupported";
  errors: unknown[];
  warnings: unknown[];
  partial: { id: string; placements: string[] }[];
  counts: { repeatedCoordinates: number; repeatedFacts: number; templateEdits: number };
  checks: string[];
  diagnostics: ISceneDiagnostic[];
  example?: string;
  law?: string;
  owner?: string;
}

let activeAttempt: IActiveAttempt | undefined;
const ATTEMPTS: Map<number, () => ISceneAttempt> = new Map();

function noteCompile(
  result: {
    readonly success: boolean;
    readonly value?: { readonly placements: readonly { readonly path: readonly string[] }[] } | null;
    readonly errors?: readonly unknown[];
    readonly warnings?: readonly unknown[];
  },
  declaration?: unknown,
): void {
  if (!activeAttempt) return;
  if (!result.success) activeAttempt.errors.push(...(result.errors ?? []));
  activeAttempt.warnings.push(...(result.warnings ?? []));
  if (result.value) {
    activeAttempt.partial.push({
      id: declaration && typeof declaration === "object" && "id" in declaration
        ? String((declaration as { id: unknown }).id)
        : "compile",
      placements: result.value.placements.map(({ path }) => path.join("/")),
    });
  }
  if (declaration !== undefined) {
    const audit = auditDeclaration(declaration);
    activeAttempt.counts.repeatedCoordinates += audit.repeatedCoordinates;
    activeAttempt.counts.repeatedFacts += audit.repeatedFacts;
    activeAttempt.counts.templateEdits += audit.templateEdits;
  }
}

function recordCheck(label: string): void {
  activeAttempt?.checks.push(label);
}

function recordDiagnostic(
  label: string,
  result: {
    readonly errors?: readonly unknown[];
    readonly warnings?: readonly unknown[];
    readonly value?: { readonly placements?: readonly { readonly path: readonly string[] }[] } | null;
  },
): void {
  activeAttempt?.diagnostics.push({
    label,
    errors: result.errors ?? [],
    warnings: result.warnings ?? [],
    partial: result.value?.placements?.map(({ path }) => path.join("/")) ?? [],
  });
}

function compile(owner: AutoMovieCompiler, id: string, space: IAutoMoviePartSpace) {
  const declaration = { type: "environment" as const, id, entries: [], space };
  const audit = auditDeclaration(declaration);
  assert.deepEqual(audit, { repeatedCoordinates: 0, repeatedFacts: 0, templateEdits: 0 },
    `scene declaration ${id} has repeated coordinates, repeated facts or template edits`);
  const result = owner.environment.compile(declaration);
  noteCompile(result, declaration);
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  assert.ok(result.value);
  recordCheck(`compiled environment ${id} with ${result.value.placements.length} placements`);
  return result.value;
}

function placement(env: NonNullable<ReturnType<AutoMovieCompiler["environment"]["compile"]>["value"]>, path: readonly string[]) {
  const found = env.placements.find((one) => JSON.stringify(one.path) === JSON.stringify(path));
  assert.ok(found, JSON.stringify(env.placements.map((one) => one.path)));
  recordCheck(`placement ${path.join("/")}`);
  return found;
}

function stateWork(
  id: string,
  space: IAutoMoviePartSpace,
  occurrence: readonly [string, ...string[]],
  axis: string,
  to: string,
) {
  const executed: string[] = [];
  using owner = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute" && event.name === "environment.layout") executed.push(event.name);
    },
  });
  const declaration: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id, entries: [], space,
  };
  const stage: IAutoMovieStaging = {
    type: "staging",
    id: "scene-stage",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: { type: "instant", id: "stop" },
    bodies: [{
      id,
      fixed: true,
      rig: { type: "reference", target: "environment", id },
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } },
    }],
    statements: [
      { type: "instant", id: "cue", at: { type: "second", second: 1 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2 } },
      { type: "set", id: "change", occurrence, axis, to, at: { type: "instant", id: "cue" } },
    ],
  };
  assert.ok(owner.replace([declaration, stage]).success);
  const compiled = owner.staging.compile({ staging: "scene-stage" });
  assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
  const layouts = executed.length;
  const repeated = owner.staging.compile({ staging: "scene-stage" });
  assert.ok(repeated.success);
  assert.deepEqual(repeated.value.motion.environmentStates, compiled.value.motion.environmentStates);
  assert.deepEqual(repeated.warnings, compiled.warnings);
  assert.equal(executed.length, layouts, "repeated read performs no layout work");
  assert.ok(layouts <= 2, JSON.stringify({ layouts }));
  using fresh = new AutoMovieCompiler();
  assert.ok(fresh.replace([declaration, stage]).success);
  const cold = fresh.staging.compile({ staging: "scene-stage" });
  assert.ok(cold.success);
  assert.deepEqual(cold.value.motion.environmentStates, compiled.value.motion.environmentStates);
  assert.deepEqual(cold.warnings, compiled.warnings);
  return { states: compiled.value.motion.environmentStates ?? [], layouts };
}

interface IRow {
  readonly id: number;
  readonly name: string;
  readonly families: string;
  readonly request: string;
}

function parseRows(markdown: string): readonly IRow[] {
  const rows: IRow[] = [];
  for (const line of markdown.split("\n")) {
    const match = /^\| (\d+) \| ([^|]+) \| ([^|]+) \| (.+) \| [^|]+ \|$/u.exec(line.trimEnd());
    if (match) rows.push({
      id: Number(match[1]), name: match[2]!.trim(), families: match[3]!.trim(), request: match[4]!.trim(),
    });
  }
  return rows;
}

function listDigest(markdown: string): string {
  return "sha256:" + createHash("sha256").update(markdown, "utf8").digest("hex");
}

function buildReport(
  rows: readonly IRow[],
  records: ReadonlyMap<number, ISceneAttempt>,
  expectedDigest?: string,
  markdown?: string,
  skipped: ReadonlyMap<number, string> = new Map(),
) {
  if (rows.length < 12) throw new Error("The unseen list has fewer than twelve scenes.");
  const ids = new Set<number>();
  const requests = new Set<string>();
  for (const row of rows) {
    if (ids.has(row.id)) throw new Error(`Duplicate unseen scene id ${row.id}.`);
    ids.add(row.id);
    const request = row.request.trim();
    if (!request || requests.has(request)) throw new Error(`Missing or duplicate request for scene ${row.id}.`);
    requests.add(request);
  }
  const families = ["Focus", "Spine", "Court", "Tiers", "Stack", "Network", "Gate", "Work line", "Ground"];
  for (const family of families)
    if (!rows.some((row) => row.families.split(/,|\+/u).map((part) => part.trim()).includes(family)))
      throw new Error(`The unseen list has no scene for ${family}.`);
  const combined = rows.filter(({ families: label }) => {
    const names = label.split(",")[0]!.split("+").map((name) => name.trim());
    return new Set(names.filter((name) => families.includes(name))).size >= 2;
  });
  if (combined.length < 3) throw new Error("At least three scenes must combine families.");
  if (expectedDigest !== undefined || markdown !== undefined) {
    if (markdown === undefined || expectedDigest === undefined)
      throw new Error("The unseen list and its matching digest are required together.");
    if (listDigest(markdown) !== expectedDigest) throw new Error("Disclosed list digest mismatch.");
    assert.deepEqual(rows, parseRows(markdown), "Report rows differ from the disclosed list.");
  }
  for (const [id, reason] of skipped)
    if (!ids.has(id) || records.has(id) || !reason.trim()) throw new Error(`Invalid omission for scene ${id}.`);
  let satisfied = 0;
  let unsupported = 0;
  const unsupportedNames: string[] = [];
  for (const id of records.keys())
    if (!rows.some((row) => row.id === id))
      throw new Error(`Result names scene ${id}, which is not in the list.`);
  for (const row of rows) {
    const record = records.get(row.id);
    if (record === undefined) {
      if (!skipped.has(row.id)) throw new Error(`Missing result or reason for scene ${row.id}.`);
      continue;
    }
    if (record.id !== row.id) throw new Error(`Wrong result for scene ${row.id}.`);
    if (record.status === "satisfied") {
      if (record.errors.length > 0) throw new Error(`Satisfied scene ${row.name} records errors.`);
      if (record.checks.length === 0) throw new Error(`Satisfied scene ${row.name} has no recorded checks.`);
      if (record.partial.length === 0) throw new Error(`Satisfied scene ${row.name} has no partial values.`);
      if (record.counts.repeatedCoordinates !== 0 || record.counts.repeatedFacts !== 0 ||
        record.counts.templateEdits !== 0)
        throw new Error(`Satisfied scene ${row.name} has nonzero declaration audit counts.`);
      ++satisfied;
    } else {
      if (!record.errors.length || !record.example?.trim() || !record.law?.trim() || !record.owner?.trim())
        throw new Error(`Unsupported scene ${row.name} lacks failure evidence.`);
      ++unsupported;
      unsupportedNames.push(row.name);
    }
  }
  const attempted = records.size;
  const notRun = rows.length - attempted;
  if (attempted !== satisfied + unsupported) throw new Error("Attempted must equal Satisfied plus Unsupported.");
  return { attempted, satisfied, unsupported, notRun, unsupportedNames, skipped: [...skipped] };
}

class UnsupportedRequest extends Error {}

function runAttempt(id: number, attempt: () => ISceneAttempt): ISceneAttempt {
  try {
    return attempt();
  } catch (error) {
    if (!(error instanceof UnsupportedRequest)) throw error;
    return {
      id,
      status: "unsupported",
      errors: [error.message],
      warnings: [],
      partial: [],
      counts: { repeatedCoordinates: 0, repeatedFacts: 0, templateEdits: 0 },
      checks: [],
      diagnostics: [],
      example: String(error),
      law: "The public declaration cannot express the requested result.",
      owner: "worker",
    };
  }
}

function registerAttempt(id: number, name: string, attempt: () => ISceneAttempt): void {
  assert.equal(ATTEMPTS.has(id), false, `Duplicate attempt for scene ${id}.`);
  assert.equal(parseRows(LIST_MARKDOWN).find((row) => row.id === id)?.name, name);
  ATTEMPTS.set(id, attempt);
}

function sceneTest(id: number, name: string, body: () => void): void {
  const attempt = (): ISceneAttempt => {
    const record: IActiveAttempt = {
      id,
      status: "satisfied",
      errors: [],
      warnings: [],
      partial: [],
      counts: { repeatedCoordinates: 0, repeatedFacts: 0, templateEdits: 0 },
      checks: [],
      diagnostics: [],
    };
    const previous = activeAttempt;
    activeAttempt = record;
    try {
      body();
    } finally {
      activeAttempt = previous;
    }
    return record;
  };
  registerAttempt(id, name, attempt);
  test(`scene ${id}: ${name}`, () => {
    const record = attempt();
    assert.equal(record.id, id);
    assert.equal(record.status, "satisfied");
    assert.equal(record.errors.length, 0, JSON.stringify(record.errors));
    assert.ok(record.checks.length > 0, `scene ${id} records checks`);
    assert.ok(record.partial.length > 0, `scene ${id} records partial values`);
    assert.deepEqual(record.counts, { repeatedCoordinates: 0, repeatedFacts: 0, templateEdits: 0 });
  });
}

function unsupportedSceneTest(
  id: number,
  name: string,
  body: () => { readonly example: string; readonly law: string; readonly owner: string },
): void {
  const attempt = (): ISceneAttempt => {
    const record: IActiveAttempt = {
      id,
      status: "unsupported",
      errors: [],
      warnings: [],
      partial: [],
      counts: { repeatedCoordinates: 0, repeatedFacts: 0, templateEdits: 0 },
      checks: [],
      diagnostics: [],
    };
    const previous = activeAttempt;
    activeAttempt = record;
    try {
      const result = body();
      record.example = result.example;
      record.law = result.law;
      record.owner = result.owner;
      record.checks.push(`example: ${result.example}`, `law: ${result.law}`, `owner: ${result.owner}`);
    } finally {
      activeAttempt = previous;
    }
    return record;
  };
  registerAttempt(id, name, attempt);
  test(`scene ${id}: ${name}`, () => {
    const record = attempt();
    assert.equal(record.id, id);
    assert.equal(record.status, "unsupported");
    assert.ok(record.errors.length > 0, `scene ${id} records errors`);
    assert.ok(record.partial.length > 0, `scene ${id} records partial values`);
    assert.ok(record.example && record.law && record.owner);
  });
}

sceneTest(1, "dental operatory", () => {
  const host: IAutoMovieEnvironmentDeclaration = {
    type: "environment",
    id: "operatory",
    axes: { chair: ["upright", "reclined"] },
    choices: { chair: "upright" },
    entries: [{
      type: "place",
      id: "recline-panel",
      when: { axis: "chair", option: "reclined" },
      place: { offset: { x: 0, y: 1, z: 1.5 } },
      content: { type: "object", model: { part: markerPart } },
    }],
  };
  const space = environments.AutoMovieEnvironmentStations.around({
    id: "operatory",
    host,
    room: { type: "size", width: 5, depth: 5 },
    focus: { id: "chair", model: markerPart, relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "seat", model: markerPart, relation: { keys: ["dentist", "assistant", "lamp"], gap: 0.4 } },
    sites: { use: { x: 0, y: 0.3, z: 0 } },
  });
  const executed: string[] = [];
  using owner = new AutoMovieCompiler({
    observe(event) { if (event.type === "execute" && event.name === "environment.layout") executed.push(event.name); },
  });
  const declaration: IAutoMovieEnvironmentDeclaration = { type: "environment", id: "clinic", entries: [], space };
  const baseResult = owner.environment.compile(declaration);
  noteCompile(baseResult, declaration);
  assert.ok(baseResult.success && baseResult.value);
  const env = baseResult.value;
  assert.deepEqual(auditDeclaration(declaration), { repeatedCoordinates: 0, repeatedFacts: 0, templateEdits: 0 });
  const baseLayouts = executed.length;
  assert.ok(baseLayouts <= 1);
  const stations = env.placements.filter(({ path }) => path.includes("seat"));
  assert.equal(stations.length, 3);
  assert.deepEqual(stations.map(({ path }) => path.at(-1)), ["dentist", "assistant", "lamp"]);
  const chair = placement(env, ["operatory", "chair"]).frame.position;
  // The focus is a 20 cm square. Its nearest point gives the gap and the
  // direction in which the station's local +Z must face, including corners.
  for (const { frame: { position, rotation } } of stations) {
    const dx = position.x - chair.x, dz = position.z - chair.z;
    const x = Math.max(-0.1, Math.min(dx, 0.1)) - dx;
    const z = Math.max(-0.1, Math.min(dz, 0.1)) - dz;
    near(Math.hypot(x, z), 0.4);
    near(2 * (rotation.x * rotation.z + rotation.w * rotation.y), x / 0.4);
    near(1 - 2 * (rotation.x ** 2 + rotation.y ** 2), z / 0.4);
  }
  const anchors = owner.environment.anchors(env);
  assert.ok(anchors.success);
  for (const key of ["dentist", "assistant", "lamp"])
    assert.ok(anchors.value.some(({ path }) => path.join("/") === `operatory/seat/${key}`));
  assert.ok(!env.placements.some(({ path }) => path[0] === "recline-panel"));
  const repeated = owner.environment.compile(declaration);
  noteCompile(repeated, declaration);
  assert.ok(repeated.success);
  assert.equal(executed.length, baseLayouts, "repeated read prepares no layout");
  const reclinedDeclaration: IAutoMovieEnvironmentDeclaration = {
    type: "environment",
    id: "clinic",
    entries: [],
    space: { ...space, layout: { ...space.layout!, choices: { chair: "reclined" } } },
  };
  const reclined = owner.environment.compile(reclinedDeclaration);
  noteCompile(reclined, reclinedDeclaration);
  assert.ok(reclined.success && reclined.value);
  assert.ok(reclined.value.placements.some(({ path }) => path[0] === "recline-panel"));
  assert.ok(executed.length - baseLayouts <= 1, "one layout for the distinct reclined state");
  recordCheck(`station keys ${stations.map(({ path }) => path.at(-1)).join(",")}`);
  recordCheck(`anchors ${anchors.value.length}; layout runs ${baseLayouts} + ${executed.length - baseLayouts}`);
  using stateOwner = new AutoMovieCompiler();
  const stage: IAutoMovieStaging = {
    type: "staging",
    id: "scene-stage",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: { type: "instant", id: "stop" },
    bodies: [{
      id: "clinic",
      fixed: true,
      rig: { type: "reference", target: "environment", id: "clinic" },
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } },
    }],
    statements: [
      { type: "instant", id: "cue", at: { type: "second", second: 1 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2 } },
      { type: "set", id: "change", occurrence: ["clinic"], axis: "chair", to: "reclined", at: { type: "instant", id: "cue" } },
    ],
  };
  assert.ok(stateOwner.replace([declaration, stage]).success);
  const staged = stateOwner.staging.compile({ staging: "scene-stage" });
  assert.equal(staged.success, false);
  const fault = staged.errors.find(({ segments }) => segments.includes("axis"));
  assert.ok(fault);
  recordDiagnostic("original timed root set", { errors: staged.errors, warnings: staged.warnings });
});

sceneTest(2, "orchard trellis", () => {
  const changed: IAutoMoviePartSpace = {
    type: "space",
    id: "pear",
    places: [{ name: "marker", frame: AT(0), use: { part: markerPart } }],
    layout: {
      type: "environment",
      id: "pear",
      axes: { season: ["bare", "fruit"] },
      choices: { season: "bare" },
      entries: [{
        type: "place",
        id: "fruit",
        when: { axis: "season", option: "fruit" },
        place: { offset: { x: 0, y: 0.5, z: 0 } },
        content: { type: "object", model: { part: markerPart } },
      }],
    },
  };
  const space = environments.AutoMovieEnvironmentSpine.compose({
    id: "orchard",
    cells: { name: "row", keys: ["apple", "pear", "plum"], space: markerSpace(), byKey: { pear: { space: changed } } },
    spacing: 2.5,
    course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 }] },
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "orchard", space);
  const rows = env.placements.filter(({ path }) => path[0] === "row");
  assert.deepEqual(rows.map(({ path }) => path[1]), ["apple", "pear", "plum"]);
  rows.forEach(({ frame }, index) => near(frame.position.z, index * 2.5));
  assert.ok(!env.placements.some(({ path }) => path.includes("fruit")));
  const siblings = (place: typeof env) => {
    const drawn = owner.environment.display(place);
    assert.ok(drawn.success);
    assert.deepEqual(drawn.warnings ?? [], []);
    return ["apple", "plum"].map((key) => {
      const marker = placement(place, ["row", key, "marker"]);
      const matches = drawn.value.filter(({ placement }) => placement === marker.id);
      assert.equal(matches.length, 1, key);
      return matches[0]!;
    });
  };
  const originalDraws = structuredClone(siblings(env));
  const changedFruit: IAutoMoviePartSpace = {
    ...changed,
    layout: { ...changed.layout!, choices: { season: "fruit" } },
  };
  const fruited = compile(owner, "orchard", environments.AutoMovieEnvironmentSpine.compose({
    id: "orchard",
    cells: { name: "row", keys: ["apple", "pear", "plum"], space: markerSpace(), byKey: { pear: { space: changedFruit } } },
    spacing: 2.5,
    course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 }] },
  }));
  assert.equal(fruited.placements.filter(({ path }) => path.includes("fruit")).length, 1);
  assert.deepEqual(siblings(fruited), originalDraws);
  assert.deepEqual(siblings(env), originalDraws);
  assert.deepEqual(siblings(compile(owner, "orchard", space)), originalDraws);
  for (const key of ["apple", "plum"])
    assert.deepEqual(
      placement(fruited, ["row", key, "marker"]).frame,
      placement(env, ["row", key, "marker"]).frame,
    );
  const work = stateWork("orchard", space, ["orchard", "row", "pear"], "season", "fruit");
  assert.deepEqual(work.states.map(({ from, choices }) => [from, choices['["orchard","row","pear"]']?.season]), [[0, "bare"], [1, "fruit"]]);
});

sceneTest(3, "school quadrangle", () => {
  const court = environments.AutoMovieEnvironmentCourt.compose({
    id: "quadrangle",
    radius: 5,
    cells: { name: "cell", keys: ["north", "east", "south", "west"], space: markerSpace(true) },
    middle: { name: "middle", frame: AT(0), space: markerSpace(true) },
  });
  const turn = { xyz: [0, 0, 0], xyzw: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] } as const;
  const space: IAutoMoviePartSpace = {
    type: "space",
    id: "school",
    places: [],
    children: [{ name: "court", frame: turn, space: court }],
  };
  using owner = new AutoMovieCompiler();
  const upright = compile(owner, "upright", court);
  const turned = compile(owner, "school", space);
  const cells = turned.placements.filter(({ path }) => path.includes("cell"));
  assert.deepEqual(cells.map(({ path }) => path.at(-2)), ["north", "east", "south", "west"]);
  for (const cell of cells) {
    const before = placement(upright, cell.path.slice(1));
    near(Math.hypot(cell.frame.position.x, cell.frame.position.y), 5);
    near(cell.frame.position.x, before.frame.position.x);
    near(cell.frame.position.y, -before.frame.position.z);
    near(cell.frame.position.z, before.frame.position.y);
  }
  const middle = placement(turned, ["court", "middle", "marker"]);
  near(middle.frame.position.x, 0);
  near(middle.frame.position.y, 0);
  near(middle.frame.position.z, 0);
  const anchors = owner.environment.anchors(turned);
  assert.ok(anchors.success);
  const uprightAnchors = owner.environment.anchors(upright);
  assert.ok(uprightAnchors.success);
  for (const anchor of uprightAnchors.value) {
    const mapped = anchors.value.find(({ path }) => path.join("/") === `court/${anchor.path.join("/")}`);
    assert.ok(mapped, anchor.path.join("/"));
    near(mapped.frame.position.x, anchor.frame.position.x);
    near(mapped.frame.position.y, -anchor.frame.position.z);
    near(mapped.frame.position.z, anchor.frame.position.y);
  }
  const routes = owner.environment.routeGraph(turned);
  assert.ok(routes.success);
});

sceneTest(4, "cinema balcony", () => {
  const space = environments.AutoMovieEnvironmentTiers.compose({
    id: "balcony",
    cells: { name: "row", keys: ["front", "middle", "back"], space: sightMarkerSpace() },
    rise: 0.35,
    run: 1.2,
    stage: {
      name: "stage",
      frame: AT(0),
      use: { part: { type: "frame", ports: { top: { frame: AT(0), accepts: "both" } }, sites: { top: { frame: AT(0), surface: { type: "point" } } } } },
    },
    sights: ["front", "middle", "back"].map((key) => ({
      id: key, from: ["row", key, "marker"], to: ["stage"], bound: "at-least", share: 1,
    })),
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "cinema", space);
  for (const [index, key] of ["front", "middle", "back"].entries()) {
    const row = placement(env, ["row", key, "marker"]);
    near(row.frame.position.y, index * 0.35);
    near(row.frame.position.z, index * 1.2);
  }
  const sights = owner.environment.sights(env);
  assert.ok(sights.success);
  assert.equal(sights.value?.length, 3);
  assert.ok(sights.value?.every(({ share }) => share === 1));
});

sceneTest(5, "parking garage", () => {
  const space = environments.AutoMovieEnvironmentStack.compose({
    id: "garage",
    cells: { name: "level", keys: ["ground", "deck", "roof"], space: markerSpace(true) },
    height: 3,
    links: [
      { id: "lower", from: ["level", "ground", "marker"], to: ["level", "deck", "marker"], direction: "forward" },
      { id: "upper", from: ["level", "deck", "marker"], to: ["level", "roof", "marker"], direction: "forward" },
    ],
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "parking", space);
  for (const [index, key] of ["ground", "deck", "roof"].entries())
    near(placement(env, ["level", key, "marker"]).frame.position.y, index * 3);
  const routes = owner.environment.routeGraph(env);
  assert.ok(routes.success);
  assert.equal(routes.value.links.length, 2);
  assert.deepEqual(routes.value.links.map(({ connectorId }) => connectorId.split("/").at(-1)).sort(), ["lower", "upper"]);
  for (const link of routes.value.links) near(link.length, 3);
  assert.ok(routes.value.links.some(({ from, to }) => from.includes("ground") && to.includes("deck")));
  assert.ok(routes.value.links.some(({ from, to }) => from.includes("deck") && to.includes("roof")));
  const support = owner.environment.supportReport(env);
  assert.ok(support.success);
  assert.equal(support.value.length, 3);
});

sceneTest(6, "hospital corridor", () => {
  const node = (name: string, x: number, z: number) => ({ name, frame: AT(x, 0, z), space: markerSpace() });
  const space = environments.AutoMovieEnvironmentNetwork.compose({
    id: "corridor",
    nodes: [node("west", -3, 0), node("east", 3, 0), node("north", 0, 4)],
    links: [
      { id: "east-link", from: ["west", "marker"], to: ["east", "marker"], direction: "forward" },
      { id: "north-link", from: ["west", "marker"], to: ["north", "marker"], direction: "forward" },
      { id: "return-link", from: ["north", "marker"], to: ["east", "marker"], direction: "forward" },
    ],
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "corridor", space);
  assert.deepEqual(env.placements.map(({ path }) => path[0]), ["west", "east", "north"]);
  const routes = owner.environment.routeGraph(env);
  assert.ok(routes.success);
  assert.equal(routes.value.links.length, 3);
  const lengths = routes.value.links.map(({ length }) => length).sort((a, b) => a - b);
  assert.equal(lengths.length, 3);
  near(lengths[0]!, 5);
  near(lengths[1]!, 5);
  near(lengths[2]!, 6);
});

sceneTest(7, "bank vault", () => {
  const doorModel: IAutoMoviePartModel = { type: "part-model", id: "vault-door", root: { part: doorPart } };
  const threshold = (name: string, x: number): environments.AutoMovieEnvironmentGate.IThreshold => ({
    placement: { name, frame: AT(x), use: { part: { type: "reference", target: "part-model", id: doorModel.id } } },
    control: "swing",
    active: [10, 90],
  });
  const space = environments.AutoMovieEnvironmentGate.compose({
    id: "vault",
    maxActive: 1,
    thresholds: [threshold("outer", 0), threshold("inner", 2)],
  });
  using owner = new AutoMovieCompiler();
  assert.ok(owner.parts.replace([doorModel]).success);
  const env = compile(owner, "vault", space);
  near(placement(env, ["outer"]).frame.position.x, 0);
  near(placement(env, ["inner"]).frame.position.x, 2);
  assert.equal(space.controlLimits?.[0]?.maxActive, 1);
  const drawable = (session: AutoMovieCompiler) => {
    const rest = session.environment.compile({ type: "environment", id: "vault", entries: [], space });
    assert.ok(rest.success);
    const display = session.environment.display(rest.value);
    assert.ok(display.success);
    assert.deepEqual(display.value.map(({ placement }) => placement), ["vault/outer", "vault/inner"]);
    return display.value;
  };
  const before = structuredClone(drawable(owner));
  const stage: IAutoMovieStaging = {
    type: "staging",
    id: "vault-stage",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: { type: "instant", id: "stop" },
    bodies: [
      {
        id: "vault",
        fixed: true,
        rig: { type: "reference", target: "environment", id: "vault" },
        start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } },
      },
      ...["outer", "inner"].map((name): IAutoMovieStaging["bodies"][number] => ({
        id: name,
        fixed: true,
        rig: { type: "reference", target: "part-model", id: doorModel.id },
        replaces: { path: [name], iterations: [] },
      })),
    ],
    statements: [
      { type: "instant", id: "begin", at: { type: "second", second: 0 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2 } },
      ...["outer", "inner"].map((name): IAutoMovieStaging["statements"][number] => ({
        type: "keys", id: "open-" + name, body: name, pace: { type: "keyed" },
        keys: ["begin", "stop"].map((id) => ({
          at: { type: "instant", id }, values: [{ of: "swing", value: 90, rate: 0 }],
        })),
      })),
    ],
  };
  const environmentDeclaration: IAutoMovieEnvironmentDeclaration = { type: "environment", id: "vault", entries: [], space };
  assert.ok(owner.replace([doorModel, environmentDeclaration, stage]).success);
  const played = owner.staging.motion({ staging: "vault-stage" });
  assert.equal(played.success, false);
  assert.ok(played.errors.some(({ reason }) => reason.includes("maxActive") || reason.includes("limit")));
  assert.ok(played.value);
  assert.deepEqual(drawable(owner), before);
  recordDiagnostic("default-start replacements", { errors: played.errors, warnings: played.warnings });
  const explicitStage: IAutoMovieStaging = {
    ...stage,
    id: "vault-explicit-stage",
    bodies: stage.bodies.map((body): IAutoMovieStaging["bodies"][number] => {
      const index = ["outer", "inner"].indexOf(body.id);
      if (index < 0) return body;
      return {
        ...body,
        start: { in: { type: "world" }, place: { position: { x: index * 2, y: 0, z: 0 }, rotation: STILL } },
      };
    }),
  };
  assert.ok(owner.replace([doorModel, environmentDeclaration, explicitStage]).success);
  const explicitPlayed = owner.staging.motion({ staging: "vault-explicit-stage" });
  assert.equal(explicitPlayed.success, false);
  assert.ok(explicitPlayed.errors.some(({ reason }) => reason.includes("maxActive") || reason.includes("limit")));
  assert.ok(explicitPlayed.value);
  assert.deepEqual(drawable(owner), before);
  for (const [source, answer] of [[stage, played], [explicitStage, explicitPlayed]] as const) {
    using fresh = new AutoMovieCompiler();
    assert.ok(fresh.replace([doorModel, environmentDeclaration, source]).success);
    const result = fresh.staging.motion({ staging: source.id });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors, answer.errors);
    assert.deepEqual(result.warnings, answer.warnings);
    assert.deepEqual(drawable(fresh), before);
  }
  recordCheck("default-start and original explicit-start replacement variants both reject maxActive > 1");
  recordDiagnostic("original explicit starts", { errors: explicitPlayed.errors, warnings: explicitPlayed.warnings });
});

sceneTest(8, "laundry conveyor", () => {
  const station = (name: string, x: number): environments.AutoMovieEnvironmentWorkLine.IStation => ({
    cell: { name, frame: AT(x), space: markerSpace(true) },
    wait: "wait",
  });
  const space = environments.AutoMovieEnvironmentWorkLine.compose({
    id: "conveyor",
    stations: [station("start", 0), station("fold", 3), station("pack", 6)],
    load: {
      name: "load",
      by: ["crate", "mount"],
      space: { type: "space", id: "crate", places: [{ name: "crate", frame: AT(0), use: { part: markerPart } }] },
    },
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "laundry", space);
  near(placement(env, ["load", "crate"]).frame.position.x, 0);
  const routes = owner.environment.routeGraph(env);
  assert.ok(routes.success);
  assert.equal(routes.value.links.length, 2);
  assert.deepEqual(routes.value.links.map(({ connectorId }) => connectorId.split("/").at(-1)), ["fold", "pack"]);
  assert.ok(routes.value.links[0]!.from.includes("start") && routes.value.links[0]!.to.includes("fold"));
  assert.ok(routes.value.links[1]!.from.includes("fold") && routes.value.links[1]!.to.includes("pack"));
  assert.ok(env.placements.some(({ path }) => path.join("/") === "start/marker"));
  const anchors = owner.environment.anchors(env);
  assert.ok(anchors.success);
  assert.ok(anchors.value.some(({ path }) => path.join("/") === "start/wait"));
});

unsupportedSceneTest(9, "allotment garden", () => {
  const finish = FINISH;
  const path: IAutoMovieEnvironmentPath = {
    id: "lane",
    width: 1,
    finish,
    grade: { margin: 0.5, cut: 0.5, fill: 0.5 },
    points: [{ type: "local", x: 0, z: 0 }, { type: "local", x: 4, z: 0 }],
  };
  const space = environments.AutoMovieEnvironmentGround.compose({
    id: "garden",
    seed: 7,
    terrain: {
      width: 12,
      depth: 12,
      relief: { type: "plane" },
      tolerance: 0.02,
      finish,
      water: [{
        id: "pond",
        height: 0,
        depth: 1,
        finish,
        grade: { cut: 1, fill: 1 },
        outline: { type: "rectangle", x: -2, z: -2, width: 4, depth: 4 },
      }],
    },
    paths: [path],
    landmarks: [markerAt("post", 2, 3)],
  });
  const declaration: IAutoMovieEnvironmentDeclaration = { type: "environment", id: "garden", entries: [], space };
  using owner = new AutoMovieCompiler();
  const result = owner.environment.compile(declaration);
  noteCompile(result, declaration);
  assert.equal(result.success, false);
  assert.ok(result.value);
  const fault = result.errors.find(({ segments }) => segments.join("/").includes("paths/lane"));
  assert.ok(fault);
  assert.match(fault.reason, /leaves the parcel|water/u);
  assert.ok(result.errors.some(({ reason }) => /water/u.test(reason)), JSON.stringify(result.errors));
  return {
    example: `Ground.compose path lane from (0,0) to (4,0) width 1: ${fault.reason}`,
    law: "Ground path validation admits a positive-width path on the terrain boundary and beside water, or Ground declares a non-boundary origin for local path points.",
    owner: "Geometry environment layout / Environments Ground template",
  };
});

sceneTest(10, "museum rotunda", () => {
  const stations = environments.AutoMovieEnvironmentStations.around({
    id: "sculpture-hall",
    room: { type: "size", width: 6, depth: 6 },
    focus: { id: "sculpture", model: markerPart, relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "seat", model: markerPart, relation: { keys: ["viewer", "guide", "camera"], gap: 0.5 } },
    sites: { use: { x: 0, y: 0.3, z: 0 } },
  });
  const space = environments.AutoMovieEnvironmentCourt.compose({
    id: "rotunda",
    radius: 6,
    cells: { name: "gallery", keys: ["galleryA", "galleryB", "galleryC"], space: markerSpace() },
    middle: { name: "sculpture", frame: AT(0), space: stations },
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "museum", space);
  for (const key of ["galleryA", "galleryB", "galleryC"]) {
    const cell = placement(env, ["sculpture", "gallery", key, "marker"]);
    near(Math.hypot(cell.frame.position.x, cell.frame.position.z), 6);
  }
  const seats = env.placements.filter(({ path }) => path.includes("seat"));
  assert.equal(seats.length, 3);
  assert.deepEqual(seats.map(({ path }) => path.at(-1)), ["viewer", "guide", "camera"]);
  const sculpture = env.placements.find(({ path }) => path.at(-1) === "sculpture");
  assert.ok(sculpture);
  const radii = seats.map((seat) =>
    Math.hypot(seat.frame.position.x - sculpture.frame.position.x, seat.frame.position.z - sculpture.frame.position.z));
  for (const radius of radii) assert.ok(radius > 0.5, JSON.stringify(radii));
  for (const seat of seats) {
    const dx = Math.abs(seat.frame.position.x - sculpture.frame.position.x);
    const dz = Math.abs(seat.frame.position.z - sculpture.frame.position.z);
    near(Math.hypot(Math.max(0, dx - 0.1), Math.max(0, dz - 0.1)), 0.5);
  }
});

sceneTest(11, "warehouse mezzanine", () => {
  const upper = environments.AutoMovieEnvironmentNetwork.compose({
    id: "mezzanine",
    nodes: [
      { name: "west", frame: AT(-3), space: markerSpace() },
      { name: "east", frame: AT(3), space: markerSpace() },
    ],
    links: [{ id: "bridge", from: ["west", "marker"], to: ["east", "marker"], direction: "forward" }],
  });
  const space = environments.AutoMovieEnvironmentStack.compose({
    id: "warehouse",
    cells: { name: "level", keys: ["lower", "upper"], space: markerSpace(), byKey: { upper: { space: upper } } },
    height: 4,
    links: [],
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "warehouse", space);
  near(placement(env, ["level", "lower", "marker"]).frame.position.y, 0);
  near(placement(env, ["level", "upper", "west", "marker"]).frame.position.y, 4);
  const routes = owner.environment.routeGraph(env);
  assert.ok(routes.success);
  const bridge = routes.value.links.filter(({ connectorId }) => connectorId.includes("bridge"));
  assert.ok(bridge.length >= 1);
  for (const link of bridge) near(link.length, 6);
  for (const { sections } of bridge)
    for (const { points } of sections)
      for (const point of points) near(point.y, 4);
  const support = owner.environment.supportReport(env);
  assert.ok(support.success);
});

sceneTest(12, "bottling conveyor", () => {
  const spine: IAutoMoviePartSpace = {
    ...environments.AutoMovieEnvironmentSpine.compose({
      id: "row",
      cells: { name: "cell", keys: ["front", "rear"], space: markerSpace() },
      spacing: 2,
      course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }] },
    }),
    ports: { wait: { anchor: ["cell", "front", "marker"], accepts: "both" } },
  };
  const space = environments.AutoMovieEnvironmentWorkLine.compose({
    id: "bottling",
    stations: [
      { cell: { name: "fill", frame: AT(0), space: spine }, wait: "wait" },
      { cell: { name: "cap", frame: AT(4), space: markerSpace(true) }, wait: "wait" },
    ],
    load: {
      name: "load",
      by: ["crate", "mount"],
      space: { type: "space", id: "crate", places: [{ name: "crate", frame: AT(0), use: { part: markerPart } }] },
    },
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "bottling", space);
  near(placement(env, ["load", "crate"]).frame.position.x, 0);
  const front = placement(env, ["fill", "cell", "front", "marker"]);
  const rear = placement(env, ["fill", "cell", "rear", "marker"]);
  near(rear.frame.position.z - front.frame.position.z, 2);
  assert.ok(front.path.at(-2) === "front" && rear.path.at(-2) === "rear");
  const routes = owner.environment.routeGraph(env);
  assert.ok(routes.success);
  assert.ok(routes.value.links.some(({ connectorId, from, to }) =>
    connectorId.includes("cap") && from.includes("fill") && to.includes("cap")));
});

sceneTest(13, "botanical garden", () => {
  const originalGround = environments.AutoMovieEnvironmentGround.compose({
    id: "ground",
    seed: 11,
    terrain: {
      width: 6,
      depth: 6,
      relief: { type: "plane" },
      tolerance: 0.02,
      finish: FINISH,
    },
    paths: [{
      id: "walk",
      width: 1,
      finish: FINISH,
      grade: { margin: 0.5, cut: 0.5, fill: 0.5 },
      points: [{ type: "local", x: 0, z: 0 }, { type: "local", x: 3, z: 0 }],
    }],
    landmarks: [markerAt("lamp", 1, 2)],
  });
  const originalSpace = environments.AutoMovieEnvironmentCourt.compose({
    id: "garden",
    radius: 7,
    cells: { name: "kiosk", keys: ["kioskA", "kioskB", "kioskC"], space: markerSpace() },
    middle: { name: "middle", frame: AT(0), space: originalGround },
  });
  const originalDeclaration: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "botanical", entries: [], space: originalSpace,
  };
  using originalOwner = new AutoMovieCompiler();
  const originalResult = originalOwner.environment.compile(originalDeclaration);
  assert.equal(originalResult.success, false);
  assert.ok(originalResult.value);
  const originalFault = originalResult.errors.find(({ segments }) => segments.join("/").includes("paths/walk"));
  assert.ok(originalFault);
  assert.match(originalFault.reason, /leaves the parcel/u);
  recordDiagnostic("original boundary path (0,0)-(3,0)", originalResult);
  recordCheck("original requested boundary walk refused: " + originalFault.reason);
  const ground = environments.AutoMovieEnvironmentGround.compose({
    id: "ground",
    seed: 11,
    terrain: {
      width: 6,
      depth: 6,
      relief: { type: "plane" },
      tolerance: 0.02,
      finish: FINISH,
    },
    paths: [{
      id: "walk",
      width: 1,
      finish: FINISH,
      grade: { margin: 0.5, cut: 0.5, fill: 0.5 },
      points: [{ type: "local", x: 1, z: 1 }, { type: "local", x: 3, z: 1 }],
    }],
    landmarks: [markerAt("lamp", 1, 2)],
  });
  const space = environments.AutoMovieEnvironmentCourt.compose({
    id: "garden",
    radius: 7,
    cells: { name: "kiosk", keys: ["kioskA", "kioskB", "kioskC"], space: markerSpace() },
    middle: { name: "middle", frame: AT(0), space: ground },
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "botanical", space);
  const landmark = owner.environment.anchor({ environment: env, path: ["middle", "ground", "amenities", "lamp"] });
  assert.ok(landmark.success);
  near(landmark.value.frame.position.x, 1);
  near(landmark.value.frame.position.z, 2);
  for (const key of ["kioskA", "kioskB", "kioskC"]) {
    const kiosk = placement(env, ["middle", "kiosk", key, "marker"]);
    near(Math.hypot(kiosk.frame.position.x, kiosk.frame.position.z), 7);
  }
  const routes = owner.environment.routeGraph(env);
  assert.ok(routes.success);
  const walk = routes.value.links.filter(({ connectorId }) => connectorId.endsWith("/middle/ground/paths/walk"));
  assert.equal(walk.length, 2);
  for (const [side, x, other] of [["start", 1, "end"], ["end", 3, "start"]] as const) {
    const anchor = owner.environment.anchor({ environment: env, path: ["middle", "ground", "paths", "walk", side] });
    assert.ok(anchor.success);
    near(anchor.value.frame.position.x, x);
    near(anchor.value.frame.position.z, 1);
    const link = walk.find(({ from }) => from.endsWith("/" + side));
    assert.ok(link && link.to === link.connectorId + "/" + other);
    near(link.length, 2);
    assert.deepEqual(link.sections[0]!.points[0], anchor.value.frame.position);
  }
  recordCheck("exploratory interior walk (1,1)-(3,1) compiles with landmark and kiosks");
});

sceneTest(14, "lighthouse gallery", () => {
  const gallery = environments.AutoMovieEnvironmentStations.around({
    id: "gallery",
    room: { type: "size", width: 4, depth: 4 },
    focus: { id: "lamp", model: markerPart, relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "seat", model: markerPart, relation: { keys: ["keeper", "visitor", "mirror"], gap: 0.4 } },
    sites: { use: { x: 0, y: 0.3, z: 0 } },
  });
  const space = environments.AutoMovieEnvironmentStack.compose({
    id: "lighthouse",
    cells: { name: "level", keys: ["base", "gallery"], space: markerSpace(), byKey: { gallery: { space: gallery } } },
    height: 5,
    links: [],
  });
  const standaloneSpace = environments.AutoMovieEnvironmentStations.around({
    id: "gallery",
    room: { type: "size", width: 4, depth: 4 },
    focus: { id: "lamp", model: markerPart, relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "seat", model: markerPart, relation: { keys: ["keeper", "visitor", "mirror"], gap: 0.4 } },
    sites: { use: { x: 0, y: 0.3, z: 0 } },
  });
  using owner = new AutoMovieCompiler();
  const env = compile(owner, "lighthouse", space);
  const standalone = compile(owner, "gallery-standalone", standaloneSpace);
  near(placement(env, ["level", "base", "marker"]).frame.position.y, 0);
  const seats = env.placements.filter(({ path }) => path.includes("seat"));
  assert.equal(seats.length, 3);
  assert.deepEqual(seats.map(({ path }) => path.at(-1)), ["keeper", "visitor", "mirror"]);
  const standaloneSeats = standalone.placements.filter(({ path }) => path.includes("seat"));
  assert.equal(standaloneSeats.length, 3);
  for (const seat of seats) {
    const key = seat.path.at(-1)!;
    const local = standaloneSeats.find(({ path }) => path.at(-1) === key);
    assert.ok(local);
    near(seat.frame.position.x, local.frame.position.x);
    near(seat.frame.position.z, local.frame.position.z);
    near(seat.frame.position.y, local.frame.position.y + 5);
  }
  const lamp = env.placements.find(({ path }) => path.at(-1) === "lamp");
  assert.ok(lamp);
  const radii = seats.map((seat) =>
    Math.hypot(seat.frame.position.x - lamp.frame.position.x, seat.frame.position.z - lamp.frame.position.z));
  for (const radius of radii) assert.ok(radius > 0.4, JSON.stringify(radii));
  for (const seat of seats) {
    const dx = Math.abs(seat.frame.position.x - lamp.frame.position.x);
    const dz = Math.abs(seat.frame.position.z - lamp.frame.position.z);
    near(Math.hypot(Math.max(0, dx - 0.1), Math.max(0, dz - 0.1)), 0.4);
  }
});

test("distinguishes duplicate facts, coordinates and changed public builders", () => {
  const original = () => 1;
  const before = builders({ Ground: { compose: original, extra: original } });
  const after = builders({ Ground: { compose: () => 1, added: original } });
  assert.equal(changedBuilders(before, before), 0);
  assert.equal(changedBuilders(before, after), 3);
  assert.deepEqual(auditDeclaration([{ at: { x: 2, z: 3 } }, { frame: AT(2, 0, 3) }]),
    { repeatedCoordinates: 1, repeatedFacts: 0, templateEdits: 0 });
  assert.deepEqual(auditDeclaration([{ path: ["a/b"] }, { path: ["a", "b"] }, { path: ["a/b"] }]),
    { repeatedCoordinates: 0, repeatedFacts: 1, templateEdits: 0 });
});

test("refuses an empty or shortened list and checks the disclosed digest", () => {
  const rows = parseRows(LIST_MARKDOWN);
  assert.equal(rows.length, 14);
  assert.deepEqual(rows.map(({ id }) => id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  assert.equal(listDigest(LIST_MARKDOWN), EXPECTED_DIGEST);
  const skipped = new Map(rows.map(({ id }) => [id, "List validation only."] as const));
  assert.throws(() => buildReport([], new Map()), /fewer than twelve scenes/u);
  assert.throws(() => buildReport(rows.slice(0, 11), new Map()), /fewer than twelve scenes/u);
  assert.throws(() => buildReport(rows.filter(({ families }) => !families.includes("Tiers")), new Map()), /no scene for Tiers/u);
  assert.throws(() => buildReport([...rows, { ...rows[0]!, id: 15, name: "renamed" }], new Map()),
    /duplicate request for scene 15/u);
  assert.equal(buildReport(rows, new Map(), EXPECTED_DIGEST, LIST_MARKDOWN, skipped).notRun, rows.length);
  // This disclosed fixture binds exact UTF-8 bytes, independently of the
  // row parser's tolerance for line endings and a trailing blank line.
  for (const changedBytes of [LIST_MARKDOWN.replace(/\r?\n/gu, "\r\n"), LIST_MARKDOWN + "\n"]) {
    assert.deepEqual(parseRows(changedBytes), rows);
    assert.throws(() => buildReport(rows, new Map(), EXPECTED_DIGEST, changedBytes, skipped), /digest mismatch/u);
  }
  const changed = LIST_MARKDOWN.replace("dental operatory", "dental clinic");
  assert.notEqual(listDigest(changed), EXPECTED_DIGEST);
  assert.throws(() => buildReport(parseRows(changed), new Map(), EXPECTED_DIGEST, changed, skipped), /digest mismatch/u);
  assert.throws(() => buildReport(rows, new Map(), EXPECTED_DIGEST), /required together/u);
  assert.throws(() => buildReport(rows, new Map(), undefined, LIST_MARKDOWN), /required together/u);
  for (const mismatch of [rows.slice(0, 13), [...rows].reverse(), parseRows(changed)])
    assert.throws(() => buildReport(mismatch, new Map(), EXPECTED_DIGEST, LIST_MARKDOWN), /Report rows differ/u);
  assert.throws(() => buildReport([...rows, rows[0]!], new Map()), /Duplicate unseen scene id/u);
  const two = rows.map((row) => row.id <= 11 ? row : { ...row, families: "Focus + Focus" });
  assert.throws(() => buildReport(two, new Map()), /three scenes/u);
  assert.throws(() => registerAttempt(1, rows[0]!.name, ATTEMPTS.get(1)!), /Duplicate attempt/u);
  const failure = new Error("harness fault");
  assert.throws(() => runAttempt(1, () => { throw failure; }), (error) => error === failure);
});

function runAllAttempts(rows: readonly IRow[]): ReadonlyMap<number, ISceneAttempt> {
  const records = new Map<number, ISceneAttempt>();
  for (const row of rows) {
    const attempt = ATTEMPTS.get(row.id);
    assert.ok(attempt, `attempt registered for scene ${row.id}`);
    records.set(row.id, runAttempt(row.id, attempt));
  }
  return records;
}

test("counts a scene that no type can state as unsupported", () => {
  const rows = parseRows(LIST_MARKDOWN);
  const control: IRow = { id: 99, name: "type-less control", families: "Focus", request: "A field with no public type" };
  const skipped = new Map(rows.map(({ id }) => [id, "Only the synthetic control was requested."] as const));
  const report = buildReport([...rows, control], new Map([[99, {
    id: 99,
    status: "unsupported",
    errors: ["No public type states the requested field."],
    example: control.request,
    law: "The synthetic field has no declaration type.",
    owner: "Environments",
    warnings: [],
    partial: [],
    counts: { repeatedCoordinates: 0, repeatedFacts: 0, templateEdits: 0 },
    checks: ["owner: Environments"],
    diagnostics: [],
  }]]), undefined, undefined, skipped);
  assert.deepEqual(report, {
    attempted: 1,
    satisfied: 0,
    unsupported: 1,
    notRun: 14,
    unsupportedNames: ["type-less control"],
    skipped: [...skipped],
  });
  assert.equal(report.attempted + report.notRun, rows.length + 1);
});

test("reports Attempted, Satisfied, Unsupported and Not run with unsupported names", () => {
  const rows = parseRows(LIST_MARKDOWN);
  assert.deepEqual([...ATTEMPTS.keys()].sort((a, b) => a - b), rows.map(({ id }) => id));
  const records = runAllAttempts(rows);
  const report = buildReport(rows, records, EXPECTED_DIGEST, LIST_MARKDOWN);
  assert.equal(report.attempted, report.satisfied + report.unsupported);
  assert.equal(report.attempted + report.notRun, rows.length);
  assert.equal(report.notRun, 0);
  assert.equal(report.attempted, 14);
  assert.equal(report.unsupportedNames.length, report.unsupported);
  assert.equal(report.satisfied, 13);
  assert.equal(report.unsupported, 1);
  assert.deepEqual(report.unsupportedNames, ["allotment garden"]);
  for (const [id, record] of records) {
    assert.equal(record.id, id);
    assert.ok(record.partial.length > 0, `scene ${id} records partial values`);
    assert.ok(record.checks.length > 0, `scene ${id} records checks`);
    assert.deepEqual(record.counts, { repeatedCoordinates: 0, repeatedFacts: 0, templateEdits: 0 });
  }
  assert.ok(records.get(1)!.diagnostics.length > 0, "original timed-root diagnostic retained");
  assert.ok(records.get(7)!.diagnostics.length >= 2, "default and original explicit-start variants retained");
  assert.ok(records.get(13)!.diagnostics.length > 0, "original boundary-path diagnostic retained");
  assert.ok(records.get(9)!.errors.length > 0 && records.get(9)!.warnings !== undefined);
});

test("derives the report independently of attempt order, omissions and failed attempts", () => {
  const rows = parseRows(LIST_MARKDOWN);
  const records = runAllAttempts(rows);
  const baseline = buildReport(rows, records, EXPECTED_DIGEST, LIST_MARKDOWN);
  const garden = records.get(9)!;
  for (const missing of [{ errors: [] }, { example: "" }, { law: " " }, { owner: "" }]) {
    const incomplete = new Map(records).set(9, { ...garden, ...missing });
    assert.throws(() => buildReport(rows, incomplete, EXPECTED_DIGEST, LIST_MARKDOWN),
      /Unsupported scene allotment garden lacks failure evidence/u);
  }
  for (const key of ["repeatedCoordinates", "repeatedFacts", "templateEdits"] as const) {
    const record = records.get(2)!;
    const changed = new Map(records).set(2, { ...record, counts: { ...record.counts, [key]: 1 } });
    assert.throws(() => buildReport(rows, changed, EXPECTED_DIGEST, LIST_MARKDOWN), /nonzero declaration audit counts/u);
  }
  const reordered = new Map([...records].reverse());
  assert.deepEqual(buildReport(rows, reordered, EXPECTED_DIGEST, LIST_MARKDOWN), baseline);
  const omitted = new Map([...records].filter(([id]) => id !== 2));
  assert.throws(() => buildReport(rows, omitted, EXPECTED_DIGEST, LIST_MARKDOWN), /Missing result or reason for scene 2/u);
  assert.throws(() => buildReport(rows, new Map(records).set(2, records.get(1)!)), /Wrong result for scene 2/u);
  assert.throws(() => buildReport(rows, new Map(records).set(99, records.get(1)!)), /not in the list/u);
  const skipped = new Map([[2, "Omitted by the report control."]]);
  assert.throws(() => buildReport(rows, records, EXPECTED_DIGEST, LIST_MARKDOWN, skipped), /Invalid omission/u);
  const omittedReport = buildReport(rows, omitted, EXPECTED_DIGEST, LIST_MARKDOWN, skipped);
  assert.deepEqual(omittedReport.skipped, [...skipped]);
  assert.equal(omittedReport.attempted, 13);
  assert.equal(omittedReport.notRun, 1);
  assert.equal(omittedReport.satisfied, 12);
  assert.equal(omittedReport.unsupported, 1);
  const failed = runAttempt(2, () => {
    throw new UnsupportedRequest("forced failed attempt");
  });
  assert.equal(failed.status, "unsupported");
  assert.ok(failed.errors.length > 0);
  const withFailure = new Map([...records].map(([id, record]) => [id, id === 2 ? failed : record] as const));
  const failureReport = buildReport(rows, withFailure, EXPECTED_DIGEST, LIST_MARKDOWN);
  assert.equal(failureReport.satisfied, 12);
  assert.equal(failureReport.unsupported, 2);
  assert.ok(failureReport.unsupportedNames.includes("orchard trellis"));
  const unproved = new Map([...records].map(([id, record]) => [
    id,
    id === 2
      ? {
          ...record,
          errors: ["unproved"],
          partial: [],
          counts: { repeatedCoordinates: 0, repeatedFacts: 0, templateEdits: 0 },
        }
      : record,
  ] as const));
  assert.throws(() => buildReport(rows, unproved, EXPECTED_DIGEST, LIST_MARKDOWN),
    /Satisfied scene orchard trellis records errors/u);
});
